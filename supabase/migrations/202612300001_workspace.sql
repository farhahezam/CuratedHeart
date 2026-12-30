begin;
create schema curated_private;
revoke all on schema curated_private from public, anon, authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id),
 username text unique not null check (username ~ '^[a-z][a-z0-9_]{2,31}$'),
 display_name text not null check (length(trim(display_name)) between 1 and 32),
 must_change_password boolean not null default true,
 enabled boolean not null default true,
 sessions_after timestamptz not null default clock_timestamp(),
 created_at timestamptz not null default now()
);
create table public.workspaces (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null,
 created_at timestamptz not null default now()
);
insert into public.workspaces(slug) values ('curatedheart');
create table public.workspace_members (
 workspace_id uuid references public.workspaces(id),
 user_id uuid references public.profiles(id),
 role text not null default 'admin' check (role in ('owner','admin')),
 created_at timestamptz not null default now(),
 primary key(workspace_id,user_id)
);
create unique index one_owner on public.workspace_members(workspace_id) where role='owner';
create index memberships_by_user on public.workspace_members(user_id);
create table public.matchmaking_rounds (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id),
 name text not null check (length(trim(name)) between 1 and 80),
 status text not null default 'draft' check(status in ('draft','collecting','ready','matching','messaging','completed','archived')),
 created_by uuid not null default auth.uid() references public.profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(workspace_id,id), unique(workspace_id,name)
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id),
 actor_id uuid references public.profiles(id),
 action text not null,
 record_id uuid not null,
 created_at timestamptz not null default now()
);
create index workspace_history on public.audit_logs(workspace_id,created_at desc);

-- Resolve the caller from the signed session. Never trust user metadata.
create function curated_private.member(target uuid, allow_rotation boolean default false)
returns boolean language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from public.workspace_members m
  join public.profiles p on p.id=m.user_id
  join auth.sessions s on s.user_id=p.id
  where p.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
    and (s.not_after is null or s.not_after>now())
    and s.created_at>p.sessions_after and p.enabled
    and (allow_rotation or not p.must_change_password)
    and m.role in ('owner','admin') and (target is null or m.workspace_id=target)
 )
$$;
revoke all on function curated_private.member(uuid,boolean) from public;
grant usage on schema curated_private to authenticated;
grant execute on function curated_private.member(uuid,boolean) to authenticated;

create function curated_private.reset_access() returns trigger
language plpgsql set search_path='' as $$
begin
 new.sessions_after=clock_timestamp();
 new.must_change_password=true;
 return new;
end $$;
create trigger fresh_session before update of enabled on public.profiles
 for each row when (new.enabled and not old.enabled)
 execute function curated_private.reset_access();
revoke all on function curated_private.reset_access() from public;
-- Only Auth can signal a password change. Require a fresh login afterwards.
create function curated_private.rotate_password() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.profiles set must_change_password=false, sessions_after=clock_timestamp()
 where id=new.id and enabled;
 return new;
end $$;
create trigger curated_password_changed after update of encrypted_password on auth.users
 for each row when (new.encrypted_password is distinct from old.encrypted_password and new.encrypted_password <> '')
 execute function curated_private.rotate_password();

create function curated_private.round_history() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then new.updated_at=clock_timestamp(); end if;
 insert into public.audit_logs(workspace_id,actor_id,action,record_id)
 values (coalesce(new.workspace_id,old.workspace_id),auth.uid(),'round.'||lower(tg_op),coalesce(new.id,old.id));
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger record_round before insert or update or delete on public.matchmaking_rounds
 for each row execute function curated_private.round_history();
revoke all on function curated_private.rotate_password(), curated_private.round_history() from public;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.matchmaking_rounds enable row level security;
alter table public.audit_logs enable row level security;
revoke all on public.profiles, public.workspaces, public.workspace_members, public.matchmaking_rounds, public.audit_logs from public,anon,authenticated;
grant select on public.profiles, public.workspaces, public.workspace_members, public.matchmaking_rounds, public.audit_logs to authenticated;
grant insert(workspace_id,name), update(name,status), delete on public.matchmaking_rounds to authenticated;
grant select on public.workspaces to service_role;
grant select, insert, update on public.profiles, public.workspace_members to service_role;
create policy own_profile on public.profiles for select to authenticated
 using(id=auth.uid() and curated_private.member(null,true));
create policy shared_space on public.workspaces for select to authenticated using(curated_private.member(id));
create policy roster on public.workspace_members for select to authenticated using(curated_private.member(workspace_id));
create policy shared_history on public.audit_logs for select to authenticated using(curated_private.member(workspace_id));
create policy shared_rounds on public.matchmaking_rounds for all to authenticated
 using(curated_private.member(workspace_id)) with check(curated_private.member(workspace_id));
commit;
