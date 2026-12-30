begin;
alter table public.matchmaking_rounds add column revision integer not null default 0, add column retention_days int check(retention_days between 1 and 3650);
create table public.import_batches (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 actor_id uuid not null references public.profiles, counts jsonb not null,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.import_batches enable row level security;
revoke all on public.import_batches from public,anon,authenticated;
grant select on public.import_batches to authenticated;
create policy members on public.import_batches for select to authenticated using(curated_private.member(workspace_id));
create table public.questionnaire_fields (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 batch_id uuid not null, position int not null, heading text not null, field_key text, unique(batch_id,position), foreign key(workspace_id,round_id,batch_id) references public.import_batches(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.questionnaire_fields enable row level security;
revoke all on public.questionnaire_fields from public,anon,authenticated;
grant select on public.questionnaire_fields to authenticated;
create policy members on public.questionnaire_fields for select to authenticated using(curated_private.member(workspace_id));
create table public.respondents (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 batch_id uuid not null, last_unmatched text, handle text, nickname text, age_2027 integer, reference_year int not null default 2027, location_raw text, location text, adult boolean not null default false, consent boolean not null default false, reviewed boolean not null default false, state text not null default 'active' check(state in ('active','withdrawn','archived')), unique(round_id,handle), foreign key(workspace_id,round_id,batch_id) references public.import_batches(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.respondents enable row level security;
revoke all on public.respondents from public,anon,authenticated;
grant select on public.respondents to authenticated;
create policy members on public.respondents for select to authenticated using(curated_private.member(workspace_id));
create table public.respondent_answers (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 person uuid unique not null, original jsonb not null, answers jsonb not null, foreign key(workspace_id,round_id,person) references public.respondents(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.respondent_answers enable row level security;
revoke all on public.respondent_answers from public,anon,authenticated;
grant select on public.respondent_answers to authenticated;
create policy members on public.respondent_answers for select to authenticated using(curated_private.member(workspace_id));
create table public.matching_preferences (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 person uuid unique not null, normalized jsonb not null, foreign key(workspace_id,round_id,person) references public.respondents(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.matching_preferences enable row level security;
revoke all on public.matching_preferences from public,anon,authenticated;
grant select on public.matching_preferences to authenticated;
create policy members on public.matching_preferences for select to authenticated using(curated_private.member(workspace_id));
create table public.matching_criteria (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 name text not null, settings jsonb not null, unique(round_id,name),
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.matching_criteria enable row level security;
revoke all on public.matching_criteria from public,anon,authenticated;
grant select on public.matching_criteria to authenticated;
create policy members on public.matching_criteria for select to authenticated using(curated_private.member(workspace_id));
create table public.matching_runs (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 actor_id uuid not null references public.profiles, settings jsonb not null, version text not null,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.matching_runs enable row level security;
revoke all on public.matching_runs from public,anon,authenticated;
grant select on public.matching_runs to authenticated;
create policy members on public.matching_runs for select to authenticated using(curated_private.member(workspace_id));
create table public.matches (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 run_id uuid not null, a uuid not null,b uuid not null, check(a<>b),status text not null check(status in ('suggested','locked','approved','rejected','removed')), notes text default '', foreign key(workspace_id,round_id,run_id) references public.matching_runs(workspace_id,round_id,id) on delete cascade, foreign key(workspace_id,round_id,a) references public.respondents(workspace_id,round_id,id) on delete cascade, foreign key(workspace_id,round_id,b) references public.respondents(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.matches enable row level security;
revoke all on public.matches from public,anon,authenticated;
grant select on public.matches to authenticated;
create policy members on public.matches for select to authenticated using(curated_private.member(workspace_id));
create table public.active_assignments (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 pair uuid not null,person uuid unique not null, foreign key(workspace_id,round_id,pair) references public.matches(workspace_id,round_id,id) on delete cascade, foreign key(workspace_id,round_id,person) references public.respondents(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.active_assignments enable row level security;
revoke all on public.active_assignments from public,anon,authenticated;
grant select on public.active_assignments to authenticated;
create policy members on public.active_assignments for select to authenticated using(curated_private.member(workspace_id));
create table public.match_score_details (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 pair uuid unique not null, detail jsonb not null, foreign key(workspace_id,round_id,pair) references public.matches(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.match_score_details enable row level security;
revoke all on public.match_score_details from public,anon,authenticated;
grant select on public.match_score_details to authenticated;
create policy members on public.match_score_details for select to authenticated using(curated_private.member(workspace_id));
create table public.consent_records (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null, round_id uuid not null,
 created_at timestamptz not null default now(),
 pair uuid not null, person uuid not null, permission text default 'pending',delivery text default 'unsent',unique(pair,person), foreign key(workspace_id,round_id,pair) references public.matches(workspace_id,round_id,id) on delete cascade, foreign key(workspace_id,round_id,person) references public.respondents(workspace_id,round_id,id) on delete cascade,
 unique(workspace_id,round_id,id),
 foreign key(workspace_id,round_id) references public.matchmaking_rounds(workspace_id,id) on delete cascade
);
alter table public.consent_records enable row level security;
revoke all on public.consent_records from public,anon,authenticated;
grant select on public.consent_records to authenticated;
create policy members on public.consent_records for select to authenticated using(curated_private.member(workspace_id));
create index match_left on public.matches(a);
create index match_right on public.matches(b);
create index assigned_pair on public.active_assignments(pair);
create index retention on public.respondents(round_id,created_at);
create function public.studio_write(target uuid, expected int, operation text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 w uuid; batch uuid; who uuid; item jsonb; handle_key text; repeated text[]:='{}';
 added int:=0; edited int:=0; skipped int:=0; result jsonb:='{}'; old_state text;
 pair_id uuid; run uuid; left_id uuid; right_id uuid; days int;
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
    adult=operation='edit' and coalesce((item->>'adult')::boolean,false) and coalesce((item->>'age')::int>=18,false),
    consent=operation='edit' and coalesce((item->>'consent')::boolean,false),
    reviewed=operation='edit' and coalesce((item->>'reviewed')::boolean,false)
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
   update public.respondents set state=operation,consent=false,reviewed=false where id=who;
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
 elsif operation in ('generate','manual') then
  if operation='generate' then
   update public.respondents p set last_unmatched=left(t.why,1000)
   from jsonb_to_recordset(coalesce(payload->'unmatched','[]')) as t(id uuid,why text) where p.round_id=target and p.id=t.id;
   update public.matches set status='removed' where round_id=target and status='suggested';
   delete from public.active_assignments where round_id=target and pair in (select id from public.matches where round_id=target and status='removed');
  end if;
  insert into public.matching_runs(workspace_id,round_id,actor_id,settings,version) values(w,target,auth.uid(),payload->'settings','blossom-1.0.0/studio-1') returning id into run;
  for item in select value from jsonb_array_elements(payload->'pairs') loop
   left_id:=(item->>'a')::uuid; right_id:=(item->>'b')::uuid;
   if exists(select from public.matches where round_id=target and status='rejected' and a in(left_id,right_id) and b in(left_id,right_id)) then raise exception 'rejected'; end if;
   if (select count(*) from public.respondents where id in(left_id,right_id) and round_id=target and adult and consent and reviewed and state='active' and handle~'^[a-z0-9_]{1,15}$' and age_2027>=18)<>2 then raise exception 'ineligible';end if;
   insert into public.matches(workspace_id,round_id,run_id,a,b,status) values(w,target,run,left_id,right_id,case when operation='manual' then 'locked' else 'suggested' end) returning id into pair_id;
   insert into public.active_assignments(workspace_id,round_id,pair,person) values(w,target,pair_id,left_id),(w,target,pair_id,right_id);
   insert into public.match_score_details(workspace_id,round_id,pair,detail) values(w,target,pair_id,item->'detail');
  end loop;
 elsif operation in ('approved','locked','removed','rejected','notes') then
  pair_id:=(payload->>'id')::uuid;
  select status,a,b into old_state,left_id,right_id from public.matches where round_id=target and id=pair_id and status in ('approved','locked','suggested');
  if old_state is null then raise exception 'inactive';end if;
  if operation='notes' then
   update public.matches set notes=left(payload->>'notes',2000) where id=pair_id;
  else
   if old_state='approved' and operation not in ('removed','rejected') then raise exception 'approved';end if;
   update public.matches set status=operation where id=pair_id;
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
create function public.studio_read(target uuid) returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
'id',r.id,'name',r.name,'revision',r.revision,'days',r.retention_days,'status',r.status,
'people',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'why',p.last_unmatched,'state',p.state,'adult',p.adult,'reviewed',p.reviewed,'consent',p.consent,'created_at',p.created_at,'raw',a.answers,'original',a.original) order by p.id) from public.respondents p join public.respondent_answers a on a.person=p.id where p.round_id=r.id),'[]'),
'pairs',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'a',m.a,'b',m.b,'status',m.status,'detail',d.detail,'notes',m.notes) order by m.id) from public.matches m join public.match_score_details d on d.pair=m.id where m.round_id=r.id and m.status<>'removed'),'[]'),
'batches',coalesce((select jsonb_agg(jsonb_build_object('date',b.created_at,'counts',b.counts) order by b.created_at desc) from public.import_batches b where b.round_id=r.id),'[]'),
'last',(select settings from public.matching_runs where round_id=target order by created_at desc limit 1),
'presets',coalesce((select jsonb_object_agg(c.name,c.settings) from public.matching_criteria c where c.round_id=r.id),'{}'))
from public.matchmaking_rounds r where r.id=target
$$;
revoke all on function public.studio_read(uuid) from public,anon;
grant execute on function public.studio_read(uuid) to authenticated;
create function public.studio_totals() returns table(round_id uuid, total bigint, eligible bigint, suggested bigint, approved bigint, paired bigint)
language sql stable security invoker set search_path='' as $$
 select r.id,p.total,p.eligible,m.suggested,m.approved,m.paired from public.matchmaking_rounds r
 cross join lateral (select count(*) total,count(*) filter(where adult and consent and reviewed and state='active' and handle~'^[a-z0-9_]{1,15}$' and age_2027>=18) eligible from public.respondents p where p.round_id=r.id) p
 cross join lateral (select count(*) filter(where status in ('suggested','locked')) suggested,count(*) filter(where status='approved') approved,count(*) filter(where status in ('approved','suggested','locked'))*2 paired from public.matches m where m.round_id=r.id) m
$$;
revoke all on function public.studio_totals() from public,anon;
grant execute on function public.studio_totals() to authenticated;
commit;
