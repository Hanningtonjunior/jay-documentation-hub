-- Premium entitlements, managed-service cases, invoice numbering and safe recovery records.

create extension if not exists "uuid-ossp";

alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles add column if not exists suspended_at timestamptz;
alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists agent_owner_id uuid references public.profiles(id) on delete set null;
alter table public.profiles add column if not exists commission_rate numeric(5,2) not null default 0;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('customer', 'staff', 'agent', 'admin', 'owner'));
alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check
  check (status in ('active', 'suspended', 'disabled'));
alter table public.profiles drop constraint if exists profiles_commission_rate_check;
alter table public.profiles add constraint profiles_commission_rate_check
  check (commission_rate >= 0 and commission_rate <= 100);
drop index if exists public.profiles_stripe_customer_uidx;
create unique index profiles_stripe_customer_uidx on public.profiles(stripe_customer_id);

create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, role, status)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''), 'customer', 'active')
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute function public.handle_new_user_profile();
insert into public.profiles(id, full_name, role, status)
select id, nullif(raw_user_meta_data ->> 'full_name', ''), 'customer', 'active'
from auth.users on conflict (id) do nothing;

create table if not exists public.plans (
  id uuid primary key default uuid_generate_v4(),
  code text not null unique,
  name text not null,
  description text not null default '',
  audience text not null default 'customer',
  status text not null default 'active',
  price_monthly numeric(12,2),
  price_yearly numeric(12,2),
  currency text not null default 'USD',
  stripe_price_monthly_id text,
  stripe_price_yearly_id text,
  features jsonb not null default '{}',
  limits jsonb not null default '{}',
  grace_period_days integer not null default 7,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plans_audience_check check (audience in ('customer', 'managed_domain', 'byo_domain', 'staff', 'agent', 'admin')),
  constraint plans_status_check check (status in ('draft', 'active', 'archived')),
  constraint plans_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint plans_prices_nonnegative check (
    (price_monthly is null or price_monthly >= 0) and
    (price_yearly is null or price_yearly >= 0)
  ),
  constraint plans_grace_check check (grace_period_days between 0 and 90)
);

create table if not exists public.plan_status_history (
  id uuid primary key default uuid_generate_v4(),
  plan_id uuid not null references public.plans(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  before_value jsonb,
  after_value jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  stripe_checkout_session_id text unique,
  status text not null default 'incomplete',
  billing_interval text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  grace_ends_at timestamptz,
  cancel_at_period_end boolean not null default false,
  cancelled_at timestamptz,
  ended_at timestamptz,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscriptions_status_check check (status in ('incomplete', 'trialing', 'active', 'past_due', 'grace', 'paused', 'cancelled', 'unpaid', 'expired')),
  constraint subscriptions_interval_check check (billing_interval is null or billing_interval in ('month', 'year'))
);
create index if not exists subscriptions_user_status_idx
  on public.subscriptions (user_id, status, current_period_end desc);

create table if not exists public.subscription_status_history (
  id uuid primary key default uuid_generate_v4(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  stripe_event_id text unique,
  from_status text,
  to_status text not null,
  reason text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.usage_counters (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  metric text not null,
  period_start date not null,
  period_end date not null,
  quantity bigint not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, metric, period_start),
  constraint usage_quantity_nonnegative check (quantity >= 0),
  constraint usage_period_valid check (period_end >= period_start)
);

create table if not exists public.service_requests (
  id uuid primary key default uuid_generate_v4(),
  reference text not null unique default ('JAY-SVC-' || upper(substr(replace(uuid_generate_v4()::text, '-', ''), 1, 8))),
  user_id uuid not null references auth.users(id) on delete restrict,
  service_id uuid references public.services(id) on delete set null,
  service_slug text not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  status text not null default 'received',
  priority text not null default 'normal',
  intake jsonb not null default '{}',
  customer_notes text,
  internal_notes text,
  assigned_to uuid references public.profiles(id) on delete set null,
  agent_id uuid references public.profiles(id) on delete set null,
  supplier_name text,
  supplier_reference text,
  supplier_terms text,
  cancellation_terms text,
  quote_amount numeric(12,2),
  quote_currency text,
  quote_expires_at timestamptz,
  quote_approved_at timestamptz,
  invoice_id uuid references public.invoices(id) on delete set null,
  payment_status text not null default 'unpaid',
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_requests_status_check check (status in ('received', 'triage', 'awaiting_documents', 'in_review', 'quoted', 'awaiting_payment', 'paid', 'assigned', 'in_progress', 'customer_review', 'revision_requested', 'completed', 'cancelled', 'declined')),
  constraint service_requests_priority_check check (priority in ('normal', 'priority', 'urgent')),
  constraint service_requests_payment_check check (payment_status in ('unpaid', 'payment_pending', 'paid', 'partially_refunded', 'refunded', 'waived')),
  constraint service_requests_quote_check check (quote_amount is null or quote_amount >= 0),
  constraint service_requests_quote_currency_check check (quote_currency is null or quote_currency ~ '^[A-Z]{3}$')
);
create index if not exists service_requests_user_created_idx on public.service_requests(user_id, created_at desc);
create index if not exists service_requests_queue_idx on public.service_requests(status, priority, created_at);
create index if not exists service_requests_assignment_idx on public.service_requests(assigned_to, status, created_at);

create table if not exists public.service_request_events (
  id uuid primary key default uuid_generate_v4(),
  service_request_id uuid not null references public.service_requests(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  from_status text,
  to_status text,
  customer_visible boolean not null default false,
  message text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists service_request_events_request_idx
  on public.service_request_events(service_request_id, created_at);

create table if not exists public.booking_change_requests (
  id uuid primary key default uuid_generate_v4(),
  flight_booking_id uuid not null references public.flight_bookings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  request_type text not null,
  reason text not null,
  status text not null default 'requested',
  provider_reference text,
  provider_policy_snapshot jsonb,
  requested_amount numeric(12,2),
  approved_amount numeric(12,2),
  currency text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint booking_change_type_check check (request_type in ('cancellation', 'refund')),
  constraint booking_change_status_check check (status in ('requested', 'under_review', 'provider_pending', 'approved', 'declined', 'completed', 'cancelled')),
  constraint booking_change_amounts_check check ((requested_amount is null or requested_amount >= 0) and (approved_amount is null or approved_amount >= 0))
);

create table if not exists public.communication_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  transactional_email boolean not null default true,
  service_updates boolean not null default true,
  marketing_email boolean not null default false,
  marketing_consent_at timestamptz,
  unsubscribed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.account_deletion_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'requested',
  reason text,
  requested_at timestamptz not null default now(),
  scheduled_for timestamptz,
  completed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  constraint account_deletion_status_check check (status in ('requested', 'verified', 'scheduled', 'completed', 'cancelled', 'declined'))
);
create unique index if not exists account_deletion_open_uidx on public.account_deletion_requests(user_id) where status in ('requested', 'verified', 'scheduled');
create unique index if not exists booking_change_open_uidx
  on public.booking_change_requests(flight_booking_id, request_type)
  where status in ('requested', 'under_review', 'provider_pending', 'approved');

alter table public.documents add column if not exists malware_scan_status text not null default 'pending';
alter table public.documents add column if not exists retention_until date;
alter table public.documents add column if not exists deleted_at timestamptz;
alter table public.documents drop constraint if exists documents_malware_scan_status_check;
alter table public.documents add constraint documents_malware_scan_status_check
  check (malware_scan_status in ('pending', 'clean', 'rejected', 'infected', 'failed', 'timed_out'));

create sequence if not exists public.invoice_number_seq;
alter table public.invoices add column if not exists invoice_number text;
alter table public.invoices add column if not exists tax_amount numeric(12,2) not null default 0;
alter table public.invoices add column if not exists refunded_amount numeric(12,2) not null default 0;
alter table public.invoices add column if not exists reconciliation_status text not null default 'unreconciled';
create unique index if not exists invoices_number_uidx on public.invoices(invoice_number) where invoice_number is not null;

create or replace function public.assign_invoice_number()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.invoice_number is null then
    new.invoice_number := 'JAY-' || to_char(current_date, 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 8, '0');
  end if;
  return new;
end;
$$;
drop trigger if exists assign_invoice_number on public.invoices;
create trigger assign_invoice_number before insert on public.invoices
for each row execute function public.assign_invoice_number();
update public.invoices set invoice_number = 'JAY-' || to_char(created_at, 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 8, '0') where invoice_number is null;

alter table public.payments add column if not exists payment_fee numeric(12,2);
alter table public.payments add column if not exists refunded_amount numeric(12,2) not null default 0;
alter table public.payments add column if not exists reconciliation_status text not null default 'unreconciled';
alter table public.flight_bookings add column if not exists tax_amount numeric(12,2) not null default 0;
alter table public.flight_bookings add column if not exists fare_conditions jsonb;
alter table public.flight_bookings add column if not exists ancillary_payload jsonb not null default '[]';

-- PostgreSQL unique indexes allow multiple NULLs. Full indexes are required so
-- PostgREST `on_conflict` upserts can infer the arbiter without a predicate.
drop index if exists public.invoices_stripe_checkout_session_uidx;
create unique index invoices_stripe_checkout_session_uidx on public.invoices(stripe_checkout_session_id);
drop index if exists public.invoices_checkout_attempt_user_uidx;
create unique index invoices_checkout_attempt_user_uidx on public.invoices(user_id, checkout_attempt_id);
drop index if exists public.flight_bookings_stripe_session_uidx;
create unique index flight_bookings_stripe_session_uidx on public.flight_bookings(stripe_session_id);
drop index if exists public.flight_bookings_duffel_order_uidx;
create unique index flight_bookings_duffel_order_uidx on public.flight_bookings(duffel_order_id);
drop index if exists public.duffel_orders_booking_uidx;
create unique index duffel_orders_booking_uidx on public.duffel_orders(flight_booking_id);
drop index if exists public.duffel_orders_duffel_order_id_uidx;
create unique index duffel_orders_duffel_order_id_uidx on public.duffel_orders(duffel_order_id);
drop index if exists public.payments_stripe_intent_uidx;
create unique index payments_stripe_intent_uidx on public.payments(stripe_payment_intent_id);
drop index if exists public.payment_history_provider_reference_uidx;
create unique index payment_history_provider_reference_uidx on public.payment_history(provider_reference);

create or replace function public.claim_stripe_webhook_event(p_event_id text, p_event_type text)
returns boolean language plpgsql security definer set search_path = public as $$
declare affected_rows integer := 0;
begin
  insert into public.stripe_webhook_events(id, type, status, error)
  values (p_event_id, p_event_type, 'processing', null)
  on conflict (id) do nothing;
  if found then return true; end if;

  update public.stripe_webhook_events
  set status = 'processing', error = null, updated_at = now()
  where id = p_event_id
    and (status = 'failed' or (status = 'processing' and updated_at < now() - interval '10 minutes'));
  get diagnostics affected_rows = row_count;
  return affected_rows = 1;
end;
$$;
revoke all on function public.claim_stripe_webhook_event(text, text) from public, anon, authenticated;
grant execute on function public.claim_stripe_webhook_event(text, text) to service_role;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

do $$ declare table_name text; begin
  foreach table_name in array array['plans','subscriptions','usage_counters','service_requests','booking_change_requests'] loop
    execute format('drop trigger if exists %I on public.%I', 'set_' || table_name || '_updated_at', table_name);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', 'set_' || table_name || '_updated_at', table_name);
  end loop;
end $$;

insert into public.plans (code, name, description, audience, status, price_monthly, price_yearly, features, limits, display_order) values
  ('free', 'Free', 'Core account, managed requests and limited storage.', 'customer', 'active', 0, 0, '{"priority_support":false,"advanced_history":false,"exports":false,"jay_mail":"samples"}', '{"saved_travellers":1,"document_storage_bytes":26214400,"jay_mail_daily_sends":5}', 10),
  ('premium_customer', 'Premium Customer', 'Higher account limits, priority handling, exports and premium tools.', 'customer', 'active', null, null, '{"priority_support":true,"advanced_history":true,"exports":true,"premium_templates":true,"jay_mail":"standard"}', '{"saved_travellers":10,"document_storage_bytes":1073741824,"jay_mail_daily_sends":500}', 20),
  ('managed_domain', 'Managed-Domain Customer', 'Premium account plus a managed sending-domain workflow and Jay Mail access.', 'managed_domain', 'active', null, null, '{"priority_support":true,"advanced_history":true,"exports":true,"team_collaboration":true,"jay_mail":"managed_domain"}', '{"saved_travellers":25,"document_storage_bytes":5368709120,"jay_mail_daily_sends":5000}', 30),
  ('byo_domain', 'Bring Your Own Domain', 'Premium account with verified customer-owned domain sending.', 'byo_domain', 'active', null, null, '{"priority_support":true,"advanced_history":true,"exports":true,"team_collaboration":true,"jay_mail":"byo_domain"}', '{"saved_travellers":25,"document_storage_bytes":5368709120,"jay_mail_daily_sends":100}', 40),
  ('staff', 'Staff', 'Internal operational access assigned by an owner.', 'staff', 'active', null, null, '{"staff_queue":true,"internal_notes":true}', '{}', 90),
  ('agent', 'Agent', 'Scoped agent customer, booking and commission access.', 'agent', 'active', null, null, '{"agent_queue":true,"commission_statements":true}', '{}', 100),
  ('owner_admin', 'Owner / Admin', 'Full platform configuration and oversight.', 'admin', 'active', null, null, '{"admin":true}', '{}', 110)
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  audience = excluded.audience,
  features = excluded.features,
  limits = excluded.limits,
  display_order = excluded.display_order;

alter table public.plans enable row level security;
alter table public.plan_status_history enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_status_history enable row level security;
alter table public.usage_counters enable row level security;
alter table public.service_requests enable row level security;
alter table public.service_request_events enable row level security;
alter table public.booking_change_requests enable row level security;
alter table public.communication_preferences enable row level security;
alter table public.account_deletion_requests enable row level security;

drop policy if exists "Public view active plans" on public.plans;
create policy "Public view active plans" on public.plans for select using (status = 'active' and audience in ('customer', 'managed_domain', 'byo_domain'));
drop policy if exists "Users view own subscriptions" on public.subscriptions;
create policy "Users view own subscriptions" on public.subscriptions for select using (auth.uid() = user_id);
drop policy if exists "Users view own usage" on public.usage_counters;
create policy "Users view own usage" on public.usage_counters for select using (auth.uid() = user_id);
drop policy if exists "Users manage own service requests" on public.service_requests;
drop policy if exists "Users view own service requests" on public.service_requests;
drop policy if exists "Users create own service requests" on public.service_requests;
create policy "Users view own service requests" on public.service_requests for select using (auth.uid() = user_id);
create policy "Users create own service requests" on public.service_requests for insert with check (auth.uid() = user_id);
drop policy if exists "Users view own service request events" on public.service_request_events;
create policy "Users view own service request events" on public.service_request_events for select using (
  customer_visible and exists (select 1 from public.service_requests r where r.id = service_request_id and r.user_id = auth.uid())
);
drop policy if exists "Users manage own booking change requests" on public.booking_change_requests;
drop policy if exists "Users view own booking change requests" on public.booking_change_requests;
drop policy if exists "Users create own booking change requests" on public.booking_change_requests;
create policy "Users view own booking change requests" on public.booking_change_requests for select using (auth.uid() = user_id);
create policy "Users create own booking change requests" on public.booking_change_requests for insert with check (
  auth.uid() = user_id and exists (select 1 from public.flight_bookings b where b.id = flight_booking_id and b.user_id = auth.uid())
);
drop policy if exists "Users manage own communication preferences" on public.communication_preferences;
create policy "Users manage own communication preferences" on public.communication_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users view own account deletion requests" on public.account_deletion_requests;
create policy "Users view own account deletion requests" on public.account_deletion_requests for select using (auth.uid() = user_id);
drop policy if exists "Users create own account deletion requests" on public.account_deletion_requests;
create policy "Users create own account deletion requests" on public.account_deletion_requests for insert with check (auth.uid() = user_id);

do $$ begin
  if to_regprocedure('public.is_admin()') is not null then
    drop policy if exists "Admins manage plans" on public.plans;
    drop policy if exists "Admins read plan history" on public.plan_status_history;
    drop policy if exists "Admins manage subscriptions" on public.subscriptions;
    drop policy if exists "Admins read subscription history" on public.subscription_status_history;
    drop policy if exists "Admins manage service requests" on public.service_requests;
    drop policy if exists "Admins manage service request events" on public.service_request_events;
    drop policy if exists "Admins manage booking change requests" on public.booking_change_requests;
    drop policy if exists "Admins manage account deletion requests" on public.account_deletion_requests;
    create policy "Admins manage plans" on public.plans for all using (public.is_admin()) with check (public.is_admin());
    create policy "Admins read plan history" on public.plan_status_history for select using (public.is_admin());
    create policy "Admins manage subscriptions" on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());
    create policy "Admins read subscription history" on public.subscription_status_history for select using (public.is_admin());
    create policy "Admins manage service requests" on public.service_requests for all using (public.is_admin()) with check (public.is_admin());
    create policy "Admins manage service request events" on public.service_request_events for all using (public.is_admin()) with check (public.is_admin());
    create policy "Admins manage booking change requests" on public.booking_change_requests for all using (public.is_admin()) with check (public.is_admin());
    create policy "Admins manage account deletion requests" on public.account_deletion_requests for all using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;

create or replace function public.is_operator()
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('staff', 'agent', 'admin', 'owner')
      and status = 'active'
      and suspended_at is null
  );
$$;

create or replace function public.operator_can_access_service_request(p_request public.service_requests)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'active' and p.suspended_at is null and (
      p.role in ('admin', 'owner')
      or (p.role = 'staff' and p_request.assigned_to = p.id)
      or (p.role = 'agent' and p_request.agent_id = p.id)
    )
  );
$$;

drop policy if exists "Operators view scoped service requests" on public.service_requests;
create policy "Operators view scoped service requests" on public.service_requests for select
  using (public.operator_can_access_service_request(service_requests));
drop policy if exists "Operators update scoped service requests" on public.service_requests;
create policy "Operators update scoped service requests" on public.service_requests for update
  using (public.operator_can_access_service_request(service_requests))
  with check (public.operator_can_access_service_request(service_requests));

drop policy if exists "Operators view scoped service events" on public.service_request_events;
create policy "Operators view scoped service events" on public.service_request_events for select using (
  exists (select 1 from public.service_requests r where r.id = service_request_id and public.operator_can_access_service_request(r))
);

revoke all on function public.is_operator() from public;
revoke all on function public.operator_can_access_service_request(public.service_requests) from public;
grant execute on function public.is_operator() to authenticated, service_role;
grant execute on function public.operator_can_access_service_request(public.service_requests) to authenticated, service_role;
