begin;

create extension if not exists pgcrypto;

create type public.member_role as enum ('owner', 'collaborator');
create type public.event_status as enum ('draft', 'checkout_pending', 'paid', 'published', 'completed', 'cancelled', 'deletion_pending');
create type public.rsvp_mode as enum ('open', 'guest_list', 'unique_token');
create type public.rsvp_status as enum ('pending', 'attending', 'declined');
create type public.photo_status as enum ('pending', 'approved', 'rejected');
create type public.job_status as enum ('pending', 'processing', 'completed', 'failed', 'cancelled', 'dead_letter');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  locale text not null default 'es' check (locale in ('es', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.hosts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id),
  display_name text,
  status text not null default 'active' check (status in ('active', 'suspended', 'deletion_pending')),
  deletion_requested_at timestamptz,
  purge_after timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.host_members (
  host_id uuid not null references public.hosts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (host_id, user_id)
);

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('simple', 'luxe')),
  name_es text not null,
  name_en text not null,
  price_cents integer check (price_cents is null or price_cents >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  features jsonb not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.packages (code, name_es, name_en, features) values
  ('simple', 'Simple', 'Simple', '{"rsvp":true,"dashboard":true,"confirmations":true,"reminders":true,"photo_dump":false,"cost_metrics":false}'),
  ('luxe', 'Luxe', 'Luxe', '{"rsvp":true,"dashboard":true,"confirmations":true,"reminders":true,"photo_dump":true,"cost_metrics":true}');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts(id) on delete cascade,
  package_id uuid references public.packages(id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null,
  status public.event_status not null default 'draft',
  rsvp_mode public.rsvp_mode not null default 'open',
  locale text not null default 'es' check (locale in ('es', 'en')),
  timezone text not null,
  starts_at timestamptz not null,
  location_name text,
  location_address text,
  published_at timestamptz,
  rsvp_closes_at timestamptz,
  photo_retention_until timestamptz,
  deletion_requested_at timestamptz,
  purge_after timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_content (
  event_id uuid primary key references public.events(id) on delete cascade,
  content jsonb not null default '{}',
  design jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table public.event_orders (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.hosts(id),
  event_id uuid not null unique references public.events(id),
  package_id uuid not null references public.packages(id),
  package_snapshot jsonb not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'partially_refunded', 'failed')),
  stripe_checkout_session_id text unique,
  attribution_snapshot jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.event_orders(id),
  stripe_payment_intent_id text not null unique,
  stripe_checkout_session_id text,
  amount_cents integer not null check (amount_cents >= 0),
  refunded_cents integer not null default 0 check (refunded_cents >= 0),
  currency text not null default 'USD',
  status text not null check (status in ('succeeded', 'partially_refunded', 'refunded', 'failed')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  stripe_refund_id text not null unique,
  amount_cents integer not null check (amount_cents > 0),
  reason text,
  status text not null,
  created_at timestamptz not null default now()
);

create table public.financial_event_logs (
  id uuid primary key default gen_random_uuid(),
  host_id uuid references public.hosts(id),
  order_id uuid references public.event_orders(id),
  event_name text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'error', 'critical')),
  refs jsonb not null default '{}',
  data jsonb not null default '{}',
  occurred_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  max_companions smallint not null default 0 check (max_companions between 0 and 20),
  invitation_token_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (event_id, email)
);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null unique references public.guests(id) on delete cascade,
  status public.rsvp_status not null,
  dietary_restrictions text,
  message text,
  responded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guest_companions (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests(id) on delete cascade,
  full_name text not null,
  dietary_restrictions text,
  created_at timestamptz not null default now()
);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete cascade,
  companion_id uuid references public.guest_companions(id) on delete cascade,
  method text not null check (method in ('qr', 'manual')),
  checked_in_by uuid references auth.users(id),
  checked_in_at timestamptz not null default now(),
  check ((guest_id is not null) <> (companion_id is not null)),
  unique nulls not distinct (event_id, guest_id, companion_id)
);

create table public.event_cost_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  category text not null,
  label text not null,
  amount_cents integer not null check (amount_cents >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.scheduled_jobs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  job_type text not null,
  idempotency_key text not null unique,
  run_at timestamptz not null,
  payload jsonb not null default '{}',
  status public.job_status not null default 'pending',
  attempts integer not null default 0,
  max_attempts integer not null default 8,
  locked_at timestamptz,
  last_error text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index scheduled_jobs_due_idx on public.scheduled_jobs (run_at) where status = 'pending';

create table public.communication_events (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete set null,
  job_id uuid references public.scheduled_jobs(id) on delete set null,
  template_key text not null,
  locale text not null check (locale in ('es', 'en')),
  provider_message_id text,
  status text not null,
  occurred_at timestamptz not null default now(),
  data jsonb not null default '{}'
);

create table public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  storage_path text not null unique,
  original_filename text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/heic', 'image/webp')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  status public.photo_status not null default 'pending',
  moderated_by uuid references auth.users(id),
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.photo_upload_terms_acceptances (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.guests(id) on delete cascade,
  terms_version text not null,
  ip_hash text not null,
  user_agent text,
  accepted_at timestamptz not null default now()
);

create table public.photo_reports (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.event_photos(id) on delete cascade,
  guest_id uuid references public.guests(id),
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  anonymous_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  policy_version text not null,
  analytics_storage boolean not null,
  ad_storage boolean not null,
  ad_user_data boolean not null,
  ad_personalization boolean not null,
  gpc_detected boolean not null default false,
  ip_hash text,
  created_at timestamptz not null default now()
);

create table public.business_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  occurred_at timestamptz not null,
  entity_type text not null,
  entity_id uuid not null,
  source_route text not null,
  authoritative_source text not null,
  idempotency_key text not null unique,
  refs jsonb not null default '{}',
  data jsonb not null default '{}',
  senzai_sent_at timestamptz,
  senzai_attempts integer not null default 0,
  senzai_next_attempt_at timestamptz not null default now(),
  senzai_error text,
  meta_sent_at timestamptz,
  meta_error text,
  created_at timestamptz not null default now()
);

create index business_events_senzai_pending_idx on public.business_events (senzai_next_attempt_at, occurred_at)
  where senzai_sent_at is null and senzai_attempts < 12;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id),
  host_id uuid references public.hosts(id),
  event_id uuid references public.events(id),
  action text not null,
  target_type text not null,
  target_id uuid,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.platform_admins where user_id = auth.uid()) $$;

create or replace function public.is_host_member(target_host_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.host_members where host_id = target_host_id and user_id = auth.uid()) $$;

create or replace function public.can_access_event(target_event_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.is_platform_admin() or exists(
    select 1 from public.events e join public.host_members hm on hm.host_id = e.host_id
    where e.id = target_event_id and hm.user_id = auth.uid()
  )
$$;

create or replace function public.enforce_collaborator_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'collaborator' and (
    select count(*) from public.host_members where host_id = new.host_id and role = 'collaborator'
  ) >= 2 then raise exception 'A host may have at most two collaborators'; end if;
  return new;
end $$;

create trigger host_collaborator_limit before insert on public.host_members
for each row execute function public.enforce_collaborator_limit();

alter table public.profiles enable row level security;
alter table public.hosts enable row level security;
alter table public.host_members enable row level security;
alter table public.packages enable row level security;
alter table public.events enable row level security;
alter table public.event_content enable row level security;
alter table public.event_orders enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.financial_event_logs enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps enable row level security;
alter table public.guest_companions enable row level security;
alter table public.checkins enable row level security;
alter table public.event_cost_items enable row level security;
alter table public.scheduled_jobs enable row level security;
alter table public.communication_events enable row level security;
alter table public.event_photos enable row level security;
alter table public.photo_upload_terms_acceptances enable row level security;
alter table public.photo_reports enable row level security;
alter table public.consent_records enable row level security;
alter table public.business_events enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_self on public.profiles for all using (id = auth.uid() or public.is_platform_admin()) with check (id = auth.uid() or public.is_platform_admin());
create policy hosts_members_read on public.hosts for select using (public.is_platform_admin() or public.is_host_member(id));
create policy hosts_admin_write on public.hosts for all using (public.is_platform_admin() or owner_user_id = auth.uid()) with check (public.is_platform_admin() or owner_user_id = auth.uid());
create policy members_same_host_read on public.host_members for select using (public.is_platform_admin() or public.is_host_member(host_id));
create policy members_owner_write on public.host_members for all using (public.is_platform_admin() or exists(select 1 from public.hosts h where h.id = host_id and h.owner_user_id = auth.uid())) with check (public.is_platform_admin() or exists(select 1 from public.hosts h where h.id = host_id and h.owner_user_id = auth.uid()));
create policy packages_public_read on public.packages for select using (active or public.is_platform_admin());
create policy packages_admin_write on public.packages for all using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy events_member_all on public.events for all using (public.is_platform_admin() or public.is_host_member(host_id)) with check (public.is_platform_admin() or public.is_host_member(host_id));
create policy event_content_member_all on public.event_content for all using (public.can_access_event(event_id)) with check (public.can_access_event(event_id));
create policy orders_member_read on public.event_orders for select using (public.is_platform_admin() or public.is_host_member(host_id));
create policy orders_admin_write on public.event_orders for all using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy payments_member_read on public.payments for select using (public.is_platform_admin() or exists(select 1 from public.event_orders o where o.id = order_id and public.is_host_member(o.host_id)));
create policy refunds_admin_only on public.refunds for all using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy financial_logs_member_read on public.financial_event_logs for select using (public.is_platform_admin() or (host_id is not null and public.is_host_member(host_id)));
create policy guests_event_members on public.guests for all using (public.can_access_event(event_id)) with check (public.can_access_event(event_id));
create policy rsvps_event_members on public.rsvps for all using (public.can_access_event(event_id)) with check (public.can_access_event(event_id));
create policy companions_event_members on public.guest_companions for all using (exists(select 1 from public.guests g where g.id = guest_id and public.can_access_event(g.event_id))) with check (exists(select 1 from public.guests g where g.id = guest_id and public.can_access_event(g.event_id)));
create policy checkins_event_members on public.checkins for all using (public.can_access_event(event_id)) with check (public.can_access_event(event_id));
create policy costs_event_members on public.event_cost_items for all using (public.can_access_event(event_id)) with check (public.can_access_event(event_id));
create policy jobs_event_members_read on public.scheduled_jobs for select using (public.is_platform_admin() or (event_id is not null and public.can_access_event(event_id)));
create policy comms_event_members_read on public.communication_events for select using (public.is_platform_admin() or (event_id is not null and public.can_access_event(event_id)));
create policy photos_event_members on public.event_photos for all using (public.can_access_event(event_id)) with check (public.can_access_event(event_id));
create policy photo_terms_event_members on public.photo_upload_terms_acceptances for select using (public.can_access_event(event_id));
create policy photo_reports_event_members on public.photo_reports for select using (public.is_platform_admin() or exists(select 1 from public.event_photos p where p.id = photo_id and public.can_access_event(p.event_id)));
create policy consent_own_read on public.consent_records for select using (user_id = auth.uid() or public.is_platform_admin());
create policy audit_member_read on public.audit_logs for select using (public.is_platform_admin() or (host_id is not null and public.is_host_member(host_id)));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', false, 20971520, array['image/jpeg','image/png','image/heic','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

commit;
