-- Execute only on a NEW Supabase project. No user data is seeded.
begin;
create table if not exists public.study_sync_links (
 id text primary key check (id ~ '^[0-9a-f]{64}$'),
 revision integer not null default 1 check (revision > 0),
 payload text check (payload is null or length(payload) <= 750000),
 revoked boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check ((revoked and payload is null) or (not revoked and payload is not null))
);
alter table public.study_sync_links enable row level security;
revoke all on public.study_sync_links from public, anon, authenticated;
grant select,insert,update on public.study_sync_links to service_role;
create or replace function public.study_sync_create(p_id text,p_payload text)
returns integer language plpgsql security invoker set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(27027101);
 if exists(select 1 from public.study_sync_links where id=p_id) then return 0; end if;
 if (select count(*) from public.study_sync_links where not revoked)>=250
 or (select count(*) from public.study_sync_links)>=2000
 or (select count(*) from public.study_sync_links where created_at>=now()-interval '24 hours')>=75 then return -1; end if;
 insert into public.study_sync_links(id,payload) values(p_id,p_payload);
 return 1;
end; $$;
create or replace function public.study_sync_write(p_id text,p_rev integer,p_payload text)
returns integer language sql security invoker set search_path='' as $$
 update public.study_sync_links set revision=revision+1,payload=p_payload,updated_at=now()
 where id=p_id and revision=p_rev and not revoked returning revision
$$;
create or replace function public.study_sync_revoke(p_id text)
returns integer language sql security invoker set search_path='' as $$
 update public.study_sync_links set revoked=true,payload=null,revision=revision+1,updated_at=now()
 where id=p_id and not revoked returning revision
$$;
revoke all on function public.study_sync_create(text,text),public.study_sync_write(text,integer,text),public.study_sync_revoke(text) from public,anon,authenticated;
grant execute on function public.study_sync_create(text,text),public.study_sync_write(text,integer,text),public.study_sync_revoke(text) to service_role;
commit;
