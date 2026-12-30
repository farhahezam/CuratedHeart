begin;
create table public.import_layouts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  name text not null check(length(trim(name)) between 1 and 80),
  version text not null check(length(trim(version)) between 1 and 40),
  headers text[] not null,
  mapping text[] not null,
  occurrences integer[] not null,
  is_default boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id,name,version),
  check(cardinality(headers) between 2 and 80 and cardinality(headers)=cardinality(mapping)
    and cardinality(mapping)=cardinality(occurrences) and 0<all(occurrences))
);
create unique index one_default_import_layout on public.import_layouts(workspace_id) where is_default;
alter table public.import_layouts enable row level security;
revoke all on public.import_layouts from public,anon,authenticated;
grant select on public.import_layouts to authenticated;
create policy read_layouts on public.import_layouts for select to authenticated using(curated_private.member(workspace_id));

create function public.save_import_layout(space uuid, title text, edition text, headings text[], fields text[], positions integer[], preferred boolean)
returns void language plpgsql security definer set search_path='' as $$
declare saved uuid;
begin
  if not curated_private.member(space) or space is null then raise exception 'unauthorised'; end if;
  perform 1 from public.workspaces where id=space for update;
  if exists(select 1 from unnest(headings) h where h is null or length(h)>500)
     or exists(select 1 from unnest(fields) k where k is null or length(k)>64)
     or array_position(positions,null) is not null
     or exists(select k from unnest(fields) k where k<>'' group by k having count(*)>1)
     then raise exception 'invalid layout'; end if;
  if preferred then
    update public.import_layouts set is_default=false,updated_at=now() where workspace_id=space and is_default;
  end if;
  insert into public.import_layouts(workspace_id,name,version,headers,mapping,occurrences,is_default,created_by)
  values(space,trim(title),trim(edition),headings,fields,positions,preferred,auth.uid())
  on conflict(workspace_id,name,version) do update set
    headers=excluded.headers,mapping=excluded.mapping,occurrences=excluded.occurrences,
    is_default=excluded.is_default,updated_at=now()
  returning id into saved;
  insert into public.audit_logs(workspace_id,actor_id,action,record_id) values(space,auth.uid(),'import.layout',saved);
end $$;
revoke all on function public.save_import_layout(uuid,text,text,text[],text[],integer[],boolean) from public,anon;
grant execute on function public.save_import_layout(uuid,text,text,text[],text[],integer[],boolean) to authenticated;
commit;
