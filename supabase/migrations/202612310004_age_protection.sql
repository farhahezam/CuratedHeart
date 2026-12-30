begin;
alter table public.respondents add column current_age smallint check(current_age between 1 and 120);
-- A historical checkbox cannot establish a numeric current age.
update public.respondents set adult=false where adult;
alter table public.respondents add constraint verified_current_age check(not adult or (current_age is not null and current_age>=18));
update public.matchmaking_rounds set revision=revision+1;
update public.matching_runs set status='failed',completed_at=clock_timestamp() where status not in ('failed','completed');

-- Evaluate the stored answer, never a range supplied by a pairing request.
create function curated_private.age_allows(own_age int, partner int, answer text, caps jsonb)
returns boolean language plpgsql immutable set search_path='' as $$
declare
  t text:=regexp_replace(btrim(regexp_replace(translate(lower(normalize(answer,NFKC)),'’‘',''''''),'[[:space:]]+',' ','g')),'[.!]$','');
  m text[]; ceiling int; delta int;
begin
 if own_age is null or partner is null or own_age<18 or partner<18 or t is null then return false; end if;
 if own_age<=20 then
   ceiling:=(array[20,22,24])[own_age-17];
   if partner>least(ceiling,(caps->>(own_age-18))::int) then return false;end if;
 end if;
 if t in ('no preference','any','anyone','doesn''t matter','i''m open to anything','tiada pilihan') then return true;end if;
 if t='same age' then return own_age=partner;end if;
 m:=regexp_match(t,'^(?:within ([0-9]{1,2}) years? of my age|(?:someone who is )?not more than ([0-9]{1,2}) years? older or younger)$');
 if m is not null then
  delta:=coalesce(m[1],m[2])::int;
  return abs(own_age-partner)<=delta;
 end if;
 m:=regexp_match(t,'^([0-9]{1,3})(?: *(?:-|–|—|to) *([0-9]{1,3}))?$');
 if m is null then return false;end if;
 return m[1]::int>=1 and coalesce(m[2],m[1])::int<=120 and partner between m[1]::int and coalesce(m[2],m[1])::int;
end $$;
revoke all on function curated_private.age_allows(int,int,text,jsonb) from public,anon,authenticated;

create function curated_private.check_ages(target uuid,first_id uuid,second_id uuid,caps jsonb)
returns void language plpgsql set search_path='' as $$
begin
 if not exists(
 select from public.respondents a join public.respondents b on b.round_id=a.round_id
 join public.respondent_answers x on x.person=a.id join public.respondent_answers y on y.person=b.id
 where a.round_id=target and a.id=first_id and b.id=second_id and a.adult and b.adult
 and curated_private.age_allows(a.current_age,b.current_age,x.answers->>'ageRange',caps)
 and curated_private.age_allows(b.current_age,a.current_age,y.answers->>'ageRange',caps)
 ) then raise exception 'age review required';end if;
end $$;
revoke all on function curated_private.check_ages(uuid,uuid,uuid,jsonb) from public,anon,authenticated;

create or replace function public.studio_write(target uuid, expected int, operation text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 w uuid; batch uuid; who uuid; item jsonb; handle_key text; repeated text[]:='{}';
 added int:=0; edited int:=0; skipped int:=0; result jsonb:='{}'; old_state text;
 pair_id uuid; run uuid; left_id uuid; right_id uuid; next_state text;pool text; days int;
begin
 select workspace_id into w from public.matchmaking_rounds where id=target and status<>'archived' and curated_private.member(workspace_id) for update;
 if w is null or expected is distinct from (select revision from public.matchmaking_rounds where id=target) then raise exception 'refresh'; end if;
 if operation in ('import','edit','generate','manual','withdrawn','archived','active','delete','purge','removed','rejected') then
  update public.respondents set last_unmatched=null where round_id=target and last_unmatched is not null;
 end if;
 if operation in ('import','edit') then
  if operation='import' then
   insert into public.import_batches(workspace_id,round_id,actor_id,counts) values(w,target,auth.uid(),'{}') returning id into batch;
   insert into public.questionnaire_fields(workspace_id,round_id,batch_id,position,heading,field_key)
   select w,target,batch,(n-1)::int,h,payload->'mapping'->>((n-1)::int) from jsonb_array_elements_text(payload->'headers') with ordinality f(h,n);
  end if;
  for item in select value from jsonb_array_elements(payload->'rows') loop
   handle_key:=nullif(lower(regexp_replace(regexp_replace(item->'raw'->>'handle','^[[:space:]]+|[[:space:]]+$','','g'),'^@','')),'');
   if operation='edit' then
    who:=(item->>'id')::uuid;
    if not exists(select from public.respondents where round_id=target and id=who) then raise exception 'unknown';end if;
   else
    select id into who from public.respondents where round_id=target and
    ((handle_key is not null and handle=handle_key) or (handle_key is null and exists(select from public.respondent_answers where person=respondents.id and original=item->'raw'))) limit 1;
    if who is not null then
     if payload->>'mode'='review' then raise exception 'duplicate';end if;
     if (payload->>'mode') is distinct from 'update' or handle_key is null or handle_key=any(repeated) or exists(select from public.active_assignments where person=who)
      then skipped:=skipped+1;continue;end if;
    end if;
    repeated:=array_append(repeated,handle_key);
   end if;
   if who is null then
    insert into public.respondents(workspace_id,round_id,batch_id) values(w,target,batch) returning id into who;
    added:=added+1;
   else
    if exists(select from public.active_assignments where person=who) then raise exception 'paired';end if;
    edited:=edited+1;
   end if;
   update public.respondents set handle=handle_key,nickname=item->'raw'->>'nickname',age_2027=(item->>'age')::int,
    location_raw=item->'raw'->>'location',location=item->>'place',
    current_age=(item->>'currentAge')::int,
    adult=coalesce((item->>'adult')::boolean,false) and coalesce((item->>'currentAge')::int>=18,false),
    consent=coalesce((item->>'consent')::boolean,false),
    reviewed=coalesce((item->>'reviewed')::boolean,false)
   where id=who;
   insert into public.respondent_answers(workspace_id,round_id,person,original,answers) values(w,target,who,item->'raw',item->'raw')
    on conflict(person) do update set answers=excluded.answers;
   insert into public.matching_preferences(workspace_id,round_id,person,normalized) values(w,target,who,item->'norm')
    on conflict(person) do update set normalized=excluded.normalized;
  end loop;
  result:=jsonb_build_object('added',added,'updated',edited,'skipped',skipped);
  update public.import_batches set counts=result where id=batch;
 elsif operation in ('withdrawn','archived','active','delete') then
  who:=(payload->>'id')::uuid;
  if not exists(select from public.respondents where id=who and round_id=target) then raise exception 'unknown';end if;
  if operation='delete' then delete from public.respondents where id=who;
  else
   update public.respondents set state=operation,current_age=null,adult=false,consent=false,reviewed=false where id=who;
   update public.matches set status='removed' where id in (select pair from public.active_assignments where person=who);
   delete from public.active_assignments where pair in (select id from public.matches where a=who or b=who);
  end if;
 elsif operation='retention' then
  days:=(payload->>'days')::int;
  update public.matchmaking_rounds set retention_days=days where id=target;
 elsif operation='purge' then
  select retention_days into days from public.matchmaking_rounds where id=target;
  delete from public.respondents where round_id=target and created_at<now()-make_interval(days=>days);
 elsif operation='preset' then
  insert into public.matching_criteria(workspace_id,round_id,name,settings) values(w,target,payload->>'name',payload->'settings')
  on conflict(round_id,name) do update set settings=excluded.settings;
 elsif operation='verifyAges' then
   for item in select value from jsonb_array_elements(payload->'people') loop
    who:=(item->>'id')::uuid;
    update public.respondents set current_age=(item->>'currentAge')::int,
      adult=coalesce((item->>'currentAge')::int>=18,false),last_unmatched=null
      where id=who and round_id=target and state='active';
    if not found then raise exception 'unknown';end if;
    insert into public.audit_logs(workspace_id,actor_id,action,record_id) values(w,auth.uid(),'age.check',who);
   end loop;
   -- End affected reservations when confirmation is revoked or the pair is no longer safe.
   with ended as (
    update public.matches m set status='removed'
    from public.respondents a,public.respondents b,public.respondent_answers x,public.respondent_answers y,public.matching_runs j
    where m.round_id=target and m.status in ('suggested','approved','locked')
    and a.id=m.a and b.id=m.b and j.id=m.run_id and x.person=a.id and y.person=b.id
    and exists(select from jsonb_array_elements(payload->'people') v where (v->>'id')::uuid in (m.a,m.b))
    and (not a.adult or not b.adult or
     not curated_private.age_allows(a.current_age,b.current_age,x.answers->>'ageRange',j.settings->'caps') or
     not curated_private.age_allows(b.current_age,a.current_age,y.answers->>'ageRange',j.settings->'caps'))
    returning m.id
   ) delete from public.active_assignments where pair in (select id from ended);
 elsif operation='confirmations' then
   update public.respondents p set
    consent=p.consent or coalesce((payload->>'consent')::boolean,false),
    reviewed=coalesce((item_data->>'clear')::boolean,false)
    from jsonb_array_elements(payload->'people') item_data
    where p.id=(item_data->>'id')::uuid and p.round_id=target and p.state='active'
    and not exists(select from public.active_assignments where person=p.id);
 elsif operation='bulk' then
   next_state:=payload->>'action';
   if next_state is null or next_state not in ('approved','locked','rejected') or jsonb_array_length(payload->'ids')=0 then raise exception 'invalid';end if;
   for pair_id in select value::uuid from jsonb_array_elements_text(payload->'ids') loop
    select status,a,b into old_state,left_id,right_id from public.matches where round_id=target and id=pair_id and status in ('suggested','locked','approved') for update;
    if old_state is null or (old_state='approved' and next_state<>'locked') then raise exception 'inactive';end if;
    if next_state in ('approved','locked') then
     perform curated_private.check_ages(target,left_id,right_id,payload->'settings'->'caps');
     perform curated_private.check_ages(target,left_id,right_id,(select settings->'caps' from public.matching_runs where id=(select run_id from public.matches where id=pair_id)));
    end if;
    if next_state='approved' then
      if (select count(*) from public.respondents where id in(left_id,right_id) and round_id=target and adult and consent and reviewed and state='active' and handle~'^[a-z0-9_]{1,15}$' and age_2027>=18)<>2 or
       not exists(select from public.match_score_details where pair=pair_id and detail->'warnings'='[]'::jsonb and (detail->>'coverage')::int>=50)
       then raise exception 'needs review';end if;
      insert into public.consent_records(workspace_id,round_id,pair,person) values(w,target,pair_id,left_id),(w,target,pair_id,right_id);
    elsif next_state='rejected' then
      delete from public.active_assignments where pair=pair_id;
    end if;
    update public.matches set status=case when old_state='approved' then 'approved' else next_state end,
      explicitly_locked=next_state='locked' where id=pair_id;
    insert into public.audit_logs(workspace_id,actor_id,action,record_id) values(w,auth.uid(),'bulk.'||next_state,pair_id);
   end loop;
 elsif operation in ('generate','manual') then
  if operation='generate' then
   select id,pool_mode into run,pool from public.matching_runs where id=(payload->>'job')::uuid and status='saving'
    and actor_id=auth.uid() and round_id=target and source_revision=expected and settings=payload->'settings' for update;
   if run is null then raise exception 'stale run';end if;
  else
   insert into public.matching_runs(workspace_id,round_id,actor_id,settings,version,pool_mode,started_at,completed_at,pair_count)
    values(w,target,auth.uid(),payload->'settings','studio-2','manual',now(),clock_timestamp(),1) returning id into run;
  end if;
  if operation='generate' then
   update public.respondents p set last_unmatched=left(t.why,1000)
   from jsonb_to_recordset(coalesce(payload->'unmatched','[]')) as t(id uuid,why text) where p.round_id=target and p.id=t.id;
   update public.matches set status='removed' where round_id=target and status='suggested' and pool='all';
   delete from public.active_assignments where round_id=target and pair in (select id from public.matches where round_id=target and status='removed');
  end if;
  for item in select value from jsonb_array_elements(payload->'pairs') loop
   left_id:=(item->>'a')::uuid; right_id:=(item->>'b')::uuid;
   if exists(select from public.matches where round_id=target and status='rejected' and a in(left_id,right_id) and b in(left_id,right_id)) then raise exception 'rejected'; end if;
   if (select count(*) from public.respondents where id in(left_id,right_id) and round_id=target and adult and consent and reviewed and state='active' and handle~'^[a-z0-9_]{1,15}$' and age_2027>=18)<>2 then raise exception 'ineligible';end if;
   perform curated_private.check_ages(target,left_id,right_id,payload->'settings'->'caps');
   insert into public.matches(workspace_id,round_id,run_id,a,b,status) values(w,target,run,left_id,right_id,case when operation='manual' then 'locked' else 'suggested' end) returning id into pair_id;
   insert into public.active_assignments(workspace_id,round_id,pair,person) values(w,target,pair_id,left_id),(w,target,pair_id,right_id);
   insert into public.match_score_details(workspace_id,round_id,pair,detail) values(w,target,pair_id,item->'detail');
  end loop;
  if operation='generate' then
   update public.matching_runs set status='completed',completed_at=clock_timestamp(),
    eligible_count=(payload->>'eligible')::int,excluded_count=(payload->>'excluded')::int,
    combinations=(payload->>'combinations')::int,pair_count=jsonb_array_length(payload->'pairs'),
    stats=payload->'stats',unmatched_count=jsonb_array_length(payload->'unmatched') where id=run;
  end if;
 elsif operation in ('approved','locked','removed','rejected','notes') then
  pair_id:=(payload->>'id')::uuid;
  select status,a,b into old_state,left_id,right_id from public.matches where round_id=target and id=pair_id and status in ('approved','locked','suggested');
  if old_state is null then raise exception 'inactive';end if;
  if operation in ('approved','locked') then
    perform curated_private.check_ages(target,left_id,right_id,payload->'settings'->'caps');
    perform curated_private.check_ages(target,left_id,right_id,(select settings->'caps' from public.matching_runs where id=(select run_id from public.matches where id=pair_id)));
  end if;
  if operation='notes' then
   update public.matches set notes=left(payload->>'notes',2000) where id=pair_id;
  else
   if old_state='approved' and operation not in ('removed','rejected') then raise exception 'approved';end if;
   update public.matches set status=operation,explicitly_locked=operation='locked' where id=pair_id;
   if operation in ('removed','rejected') then delete from public.active_assignments where pair=pair_id;end if;
   if operation='approved' then
    insert into public.consent_records(workspace_id,round_id,pair,person) values(w,target,pair_id,left_id),(w,target,pair_id,right_id);
   end if;
  end if;
 else raise exception 'unsupported'; end if;
 update public.matchmaking_rounds set revision=revision+1 where id=target;
 insert into public.audit_logs(workspace_id,actor_id,action,record_id) values(w,auth.uid(),'studio.'||operation,coalesce(batch,run,pair_id,who,target));
 return result;
end $$;
revoke all on function public.studio_write(uuid,int,text,jsonb) from public,anon;
grant execute on function public.studio_write(uuid,int,text,jsonb) to authenticated;
revoke delete on public.matchmaking_rounds from authenticated;
create or replace function public.studio_read(target uuid) returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
'id',r.id,'name',r.name,'revision',r.revision,'days',r.retention_days,'status',r.status,
'people',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'why',p.last_unmatched,'state',p.state,'adult',p.adult,'currentAge',p.current_age,'referenceYear',p.reference_year,'reviewed',p.reviewed,'consent',p.consent,'created_at',p.created_at,'raw',a.answers,'original',a.original) order by p.id) from public.respondents p join public.respondent_answers a on a.person=p.id where p.round_id=r.id),'[]'),
'pairs',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'a',m.a,'b',m.b,'status',m.status,'run',m.run_id,'locked',m.explicitly_locked,
 'delivery',(select jsonb_agg(jsonb_build_object('person',c.person,'permission',c.permission,'delivery',c.delivery)) from public.consent_records c where c.pair=m.id),
 'detail',d.detail,'notes',m.notes) order by m.id) from public.matches m join public.match_score_details d on d.pair=m.id where m.round_id=r.id ),'[]'),
'batches',coalesce((select jsonb_agg(jsonb_build_object('date',b.created_at,'counts',b.counts) order by b.created_at desc) from public.import_batches b where b.round_id=r.id),'[]'),
'runs',coalesce((select jsonb_agg(jsonb_build_object('id',j.id,'status',j.status,'stats',j.stats,'started',coalesce(j.started_at,j.created_at),'finished',j.completed_at,'mode',j.pool_mode,'eligible',j.eligible_count,'excluded',j.excluded_count,'generated',j.pair_count,'unmatched',j.unmatched_count,'combinations',j.combinations) order by j.created_at desc) from public.matching_runs j where j.round_id=r.id),'[]'),
'last',(select settings from public.matching_runs where round_id=target and status='completed' and pool_mode<>'manual' order by created_at desc limit 1),
'presets',coalesce((select jsonb_object_agg(c.name,c.settings) from public.matching_criteria c where c.round_id=r.id),'{}'))
from public.matchmaking_rounds r where r.id=target
$$;
revoke all on function public.studio_read(uuid) from public,anon;
grant execute on function public.studio_read(uuid) to authenticated;
commit;
