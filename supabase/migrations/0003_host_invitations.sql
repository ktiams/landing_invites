begin;

create table public.host_invitations (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts(id) on delete cascade,
  email text not null,
  role public.member_role not null default 'collaborator' check (role = 'collaborator'),
  token_hash text not null unique,
  invited_by uuid references auth.users(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index host_invitations_host_idx on public.host_invitations (host_id) where accepted_at is null and revoked_at is null;

alter table public.host_invitations enable row level security;

-- Only the host owner (or a platform admin) manages invitations.
create policy invitations_owner_all on public.host_invitations for all
  using (
    public.is_platform_admin()
    or exists(select 1 from public.hosts h where h.id = host_id and h.owner_user_id = auth.uid())
  )
  with check (
    public.is_platform_admin()
    or exists(select 1 from public.hosts h where h.id = host_id and h.owner_user_id = auth.uid())
  );

commit;
