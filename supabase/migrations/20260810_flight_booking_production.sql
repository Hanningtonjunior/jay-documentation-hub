-- Production flight checkout, payment, and airline order persistence.
-- Safe to apply after the existing phase 2 migrations, or to a database where
-- those flight/payment tables have not yet been created.

create extension if not exists "uuid-ossp";

-- New profiles must never become administrators by default.
alter table if exists public.profiles alter column role set default 'customer';

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'owner')
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.duffel_quotes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  search_payload jsonb not null,
  status text not null default 'quoted',
  created_at timestamptz not null default now()
);

create table if not exists public.duffel_offers (
  id uuid primary key default uuid_generate_v4(),
  quote_id uuid references public.duffel_quotes(id) on delete cascade,
  duffel_offer_id text not null,
  airline text,
  total_amount numeric(12,2) not null,
  currency text not null,
  cabin_class text,
  raw_offer jsonb not null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.duffel_offers add column if not exists updated_at timestamptz not null default now();
create unique index if not exists duffel_offers_duffel_offer_id_uidx
  on public.duffel_offers (duffel_offer_id);

create table if not exists public.invoices (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  description text not null,
  amount numeric(12,2) not null,
  currency text not null default 'usd',
  status text not null default 'open',
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  due_date date,
  metadata jsonb not null default '{}',
  supplier_amount numeric(12,2),
  customer_amount numeric(12,2),
  customer_amount_minor bigint,
  markup_amount numeric(12,2),
  checkout_attempt_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.invoices add column if not exists metadata jsonb not null default '{}';
alter table public.invoices add column if not exists supplier_amount numeric(12,2);
alter table public.invoices add column if not exists customer_amount numeric(12,2);
alter table public.invoices add column if not exists customer_amount_minor bigint;
alter table public.invoices add column if not exists markup_amount numeric(12,2);
alter table public.invoices add column if not exists checkout_attempt_id uuid;
alter table public.invoices add column if not exists updated_at timestamptz not null default now();
create unique index if not exists invoices_stripe_checkout_session_uidx
  on public.invoices (stripe_checkout_session_id)
  where stripe_checkout_session_id is not null;
create unique index if not exists invoices_checkout_attempt_user_uidx
  on public.invoices (user_id, checkout_attempt_id)
  where checkout_attempt_id is not null;

create table if not exists public.flight_bookings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  customer_email text not null,
  stripe_session_id text,
  stripe_payment_intent_id text,
  duffel_offer_id text not null,
  duffel_order_id text,
  booking_reference text,
  ticket_numbers text[] not null default '{}',
  flight_numbers text[] not null default '{}',
  operating_carriers text[] not null default '{}',
  airline text,
  origin text,
  destination text,
  departure timestamptz,
  arrival timestamptz,
  passenger_payload jsonb not null,
  supplier_amount numeric(12,2) not null,
  customer_amount numeric(12,2) not null,
  customer_amount_minor bigint not null,
  markup_amount numeric(12,2) not null,
  currency text not null,
  status text not null default 'payment_pending',
  raw_offer jsonb not null,
  raw_order jsonb,
  booking_error jsonb,
  booking_attempt_count integer not null default 0,
  last_booking_attempt_at timestamptz,
  confirmation_email_sent_at timestamptz,
  cancellation_status text,
  refund_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint flight_bookings_amounts_nonnegative check (
    supplier_amount >= 0 and customer_amount >= 0 and markup_amount >= 0
  )
);

create unique index if not exists flight_bookings_invoice_uidx
  on public.flight_bookings (invoice_id);
create unique index if not exists flight_bookings_stripe_session_uidx
  on public.flight_bookings (stripe_session_id)
  where stripe_session_id is not null;
create unique index if not exists flight_bookings_duffel_order_uidx
  on public.flight_bookings (duffel_order_id)
  where duffel_order_id is not null;
create index if not exists flight_bookings_user_created_idx
  on public.flight_bookings (user_id, created_at desc);
create index if not exists flight_bookings_status_created_idx
  on public.flight_bookings (status, created_at desc);

create table if not exists public.duffel_orders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  quote_id uuid references public.duffel_quotes(id) on delete set null,
  offer_id uuid references public.duffel_offers(id) on delete set null,
  invoice_id uuid references public.invoices(id) on delete restrict,
  flight_booking_id uuid references public.flight_bookings(id) on delete restrict,
  stripe_session_id text,
  duffel_order_id text,
  booking_reference text,
  ticket_numbers text[] not null default '{}',
  status text not null default 'pending',
  passenger_payload jsonb not null default '[]',
  raw_order jsonb,
  error jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.duffel_orders add column if not exists invoice_id uuid references public.invoices(id) on delete restrict;
alter table public.duffel_orders add column if not exists flight_booking_id uuid references public.flight_bookings(id) on delete restrict;
alter table public.duffel_orders add column if not exists stripe_session_id text;
alter table public.duffel_orders add column if not exists booking_reference text;
alter table public.duffel_orders add column if not exists ticket_numbers text[] not null default '{}';
alter table public.duffel_orders add column if not exists error jsonb;
alter table public.duffel_orders add column if not exists updated_at timestamptz not null default now();
create unique index if not exists duffel_orders_booking_uidx
  on public.duffel_orders (flight_booking_id)
  where flight_booking_id is not null;
create unique index if not exists duffel_orders_duffel_order_id_uidx
  on public.duffel_orders (duffel_order_id)
  where duffel_order_id is not null;

create table if not exists public.payments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  invoice_id uuid references public.invoices(id) on delete restrict,
  flight_booking_id uuid references public.flight_bookings(id) on delete restrict,
  stripe_session_id text not null,
  stripe_payment_intent_id text,
  stripe_event_id text,
  amount numeric(12,2) not null,
  amount_minor bigint not null,
  currency text not null,
  status text not null,
  raw_payment jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists payments_stripe_session_uidx
  on public.payments (stripe_session_id);
create unique index if not exists payments_stripe_intent_uidx
  on public.payments (stripe_payment_intent_id)
  where stripe_payment_intent_id is not null;

create table if not exists public.payment_history (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  invoice_id uuid references public.invoices(id) on delete set null,
  consultation_id uuid,
  amount numeric(12,2) not null,
  currency text not null default 'usd',
  status text not null,
  provider text not null default 'stripe',
  provider_reference text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  entity_table text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists notifications_entity_type_uidx
  on public.notifications (type, entity_table, entity_id)
  where entity_id is not null;

create table if not exists public.stripe_webhook_events (
  id text primary key,
  type text not null,
  status text not null,
  error text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_table text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  ip_address text,
  created_at timestamptz not null default now()
);

create unique index if not exists payment_history_provider_reference_uidx
  on public.payment_history (provider_reference)
  where provider_reference is not null;

drop trigger if exists set_duffel_offers_updated_at on public.duffel_offers;
create trigger set_duffel_offers_updated_at before update on public.duffel_offers
for each row execute function public.set_updated_at();
drop trigger if exists set_invoices_updated_at on public.invoices;
create trigger set_invoices_updated_at before update on public.invoices
for each row execute function public.set_updated_at();
drop trigger if exists set_flight_bookings_updated_at on public.flight_bookings;
create trigger set_flight_bookings_updated_at before update on public.flight_bookings
for each row execute function public.set_updated_at();
drop trigger if exists set_duffel_orders_updated_at on public.duffel_orders;
create trigger set_duffel_orders_updated_at before update on public.duffel_orders
for each row execute function public.set_updated_at();
drop trigger if exists set_payments_updated_at on public.payments;
create trigger set_payments_updated_at before update on public.payments
for each row execute function public.set_updated_at();
drop trigger if exists set_stripe_webhook_events_updated_at on public.stripe_webhook_events;
create trigger set_stripe_webhook_events_updated_at before update on public.stripe_webhook_events
for each row execute function public.set_updated_at();

create or replace function public.record_flight_payment(
  p_booking_id uuid,
  p_stripe_session_id text,
  p_stripe_payment_intent_id text,
  p_stripe_event_id text,
  p_amount_minor bigint,
  p_currency text,
  p_raw_payment jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.flight_bookings%rowtype;
begin
  select * into v_booking
  from public.flight_bookings
  where id = p_booking_id
    and stripe_session_id = p_stripe_session_id
  for update;

  if not found then
    raise exception 'Flight booking does not match the Stripe session.';
  end if;

  if v_booking.customer_amount_minor <> p_amount_minor then
    raise exception 'Stripe amount does not match the trusted booking amount.';
  end if;

  if upper(v_booking.currency) <> upper(p_currency) then
    raise exception 'Stripe currency does not match the trusted booking currency.';
  end if;

  insert into public.payments (
    user_id, invoice_id, flight_booking_id, stripe_session_id,
    stripe_payment_intent_id, stripe_event_id, amount, amount_minor,
    currency, status, raw_payment
  ) values (
    v_booking.user_id, v_booking.invoice_id, v_booking.id, p_stripe_session_id,
    p_stripe_payment_intent_id, p_stripe_event_id, v_booking.customer_amount,
    p_amount_minor, upper(p_currency), 'paid', p_raw_payment
  )
  on conflict (stripe_session_id) do update set
    stripe_payment_intent_id = excluded.stripe_payment_intent_id,
    stripe_event_id = excluded.stripe_event_id,
    status = 'paid',
    raw_payment = excluded.raw_payment,
    updated_at = now();

  update public.invoices set
    status = case when status in ('booked', 'ticketed') then status else 'paid' end,
    stripe_payment_intent_id = p_stripe_payment_intent_id
  where id = v_booking.invoice_id;

  update public.flight_bookings set
    stripe_payment_intent_id = p_stripe_payment_intent_id,
    status = case
      when duffel_order_id is not null then status
      when status = 'booking_processing' then status
      else 'payment_received_booking_pending'
    end
  where id = v_booking.id;

  return v_booking.id;
end;
$$;

create or replace function public.claim_flight_booking(p_booking_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.flight_bookings set
    status = 'booking_processing',
    booking_attempt_count = booking_attempt_count + 1,
    last_booking_attempt_at = now()
  where id = p_booking_id
    and duffel_order_id is null
    and status in ('payment_received_booking_pending', 'booking_retryable');

  return found;
end;
$$;

create or replace function public.complete_flight_booking(
  p_booking_id uuid,
  p_duffel_order_id text,
  p_booking_reference text,
  p_ticket_numbers text[],
  p_flight_numbers text[],
  p_operating_carriers text[],
  p_airline text,
  p_origin text,
  p_destination text,
  p_departure timestamptz,
  p_arrival timestamptz,
  p_booking_status text,
  p_order_status text,
  p_raw_order jsonb,
  p_raw_offer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.flight_bookings%rowtype;
  v_offer public.duffel_offers%rowtype;
begin
  select * into v_booking
  from public.flight_bookings
  where id = p_booking_id
  for update;

  if not found then raise exception 'Flight booking not found.'; end if;
  if v_booking.duffel_order_id is not null and v_booking.duffel_order_id <> p_duffel_order_id then
    raise exception 'Flight booking already references a different Duffel order.';
  end if;

  select * into v_offer
  from public.duffel_offers
  where duffel_offer_id = v_booking.duffel_offer_id;

  update public.flight_bookings set
    duffel_order_id = p_duffel_order_id,
    booking_reference = p_booking_reference,
    ticket_numbers = coalesce(p_ticket_numbers, '{}'),
    flight_numbers = coalesce(p_flight_numbers, '{}'),
    operating_carriers = coalesce(p_operating_carriers, '{}'),
    airline = p_airline,
    origin = p_origin,
    destination = p_destination,
    departure = p_departure,
    arrival = p_arrival,
    status = p_booking_status,
    raw_order = p_raw_order,
    raw_offer = p_raw_offer,
    booking_error = null
  where id = p_booking_id
  returning * into v_booking;

  insert into public.duffel_orders (
    user_id, quote_id, offer_id, invoice_id, flight_booking_id,
    stripe_session_id, duffel_order_id, booking_reference, ticket_numbers,
    status, passenger_payload, raw_order, error
  ) values (
    v_booking.user_id, v_offer.quote_id, v_offer.id, v_booking.invoice_id,
    v_booking.id, v_booking.stripe_session_id, p_duffel_order_id,
    p_booking_reference, coalesce(p_ticket_numbers, '{}'), p_order_status,
    v_booking.passenger_payload, p_raw_order, null
  )
  on conflict (flight_booking_id) do update set
    duffel_order_id = excluded.duffel_order_id,
    booking_reference = excluded.booking_reference,
    ticket_numbers = excluded.ticket_numbers,
    status = excluded.status,
    raw_order = excluded.raw_order,
    error = null;

  update public.invoices set status = p_booking_status
  where id = v_booking.invoice_id;

  insert into public.notifications (
    user_id, type, title, message, entity_table, entity_id
  ) values (
    v_booking.user_id,
    'flight_booking_confirmed',
    'Flight booking confirmed',
    case
      when p_booking_reference is not null then 'Your airline booking reference is ' || p_booking_reference || '.'
      else 'Your airline order has been confirmed.'
    end,
    'flight_bookings',
    v_booking.id
  )
  on conflict (type, entity_table, entity_id) where entity_id is not null do nothing;

  return to_jsonb(v_booking);
end;
$$;

revoke all on function public.record_flight_payment(uuid, text, text, text, bigint, text, jsonb) from public, anon, authenticated;
revoke all on function public.claim_flight_booking(uuid) from public, anon, authenticated;
revoke all on function public.complete_flight_booking(uuid, text, text, text[], text[], text[], text, text, text, timestamptz, timestamptz, text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.record_flight_payment(uuid, text, text, text, bigint, text, jsonb) to service_role;
grant execute on function public.claim_flight_booking(uuid) to service_role;
grant execute on function public.complete_flight_booking(uuid, text, text, text[], text[], text[], text, text, text, timestamptz, timestamptz, text, text, jsonb, jsonb) to service_role;

alter table public.duffel_quotes enable row level security;
alter table public.duffel_offers enable row level security;
alter table public.duffel_orders enable row level security;
alter table public.invoices enable row level security;
alter table public.flight_bookings enable row level security;
alter table public.payments enable row level security;
alter table public.payment_history enable row level security;
alter table public.notifications enable row level security;
alter table public.stripe_webhook_events enable row level security;
alter table public.audit_logs enable row level security;

alter table if exists public.profiles enable row level security;
drop policy if exists "Authenticated admins manage profiles" on public.profiles;
drop policy if exists "Users read own profile" on public.profiles;
drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Admins manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Authenticated admins manage duffel quotes" on public.duffel_quotes;
drop policy if exists "Authenticated admins manage duffel offers" on public.duffel_offers;
drop policy if exists "Authenticated admins manage duffel orders" on public.duffel_orders;
drop policy if exists "Authenticated admins manage invoices" on public.invoices;
drop policy if exists "Authenticated admins manage payments" on public.payment_history;

drop policy if exists "Users view own flight bookings" on public.flight_bookings;
create policy "Users view own flight bookings" on public.flight_bookings
  for select using (auth.uid() = user_id);
drop policy if exists "Users view own duffel orders" on public.duffel_orders;
create policy "Users view own duffel orders" on public.duffel_orders
  for select using (auth.uid() = user_id);
drop policy if exists "Users view own payments" on public.payments;
create policy "Users view own payments" on public.payments
  for select using (auth.uid() = user_id);
drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications" on public.notifications
  for select using (auth.uid() = user_id);
drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users view own invoices" on public.invoices;
create policy "Users view own invoices" on public.invoices
  for select using (auth.uid() = user_id);
drop policy if exists "Users view own payment history" on public.payment_history;
create policy "Users view own payment history" on public.payment_history
  for select using (auth.uid() = user_id);

do $$
begin
  if to_regprocedure('public.is_admin()') is not null then
    execute 'drop policy if exists "Admins manage flight bookings" on public.flight_bookings';
    execute 'create policy "Admins manage flight bookings" on public.flight_bookings for all using (public.is_admin()) with check (public.is_admin())';
    execute 'drop policy if exists "Admins manage payments ledger" on public.payments';
    execute 'create policy "Admins manage payments ledger" on public.payments for all using (public.is_admin()) with check (public.is_admin())';
    execute 'drop policy if exists "Admins manage notifications" on public.notifications';
    execute 'create policy "Admins manage notifications" on public.notifications for all using (public.is_admin()) with check (public.is_admin())';
    execute 'drop policy if exists "Admins manage invoices" on public.invoices';
    execute 'create policy "Admins manage invoices" on public.invoices for all using (public.is_admin()) with check (public.is_admin())';
    execute 'drop policy if exists "Admins manage Duffel quotes" on public.duffel_quotes';
    execute 'create policy "Admins manage Duffel quotes" on public.duffel_quotes for all using (public.is_admin()) with check (public.is_admin())';
    execute 'drop policy if exists "Admins manage Duffel offers" on public.duffel_offers';
    execute 'create policy "Admins manage Duffel offers" on public.duffel_offers for all using (public.is_admin()) with check (public.is_admin())';
    execute 'drop policy if exists "Admins manage Duffel orders" on public.duffel_orders';
    execute 'create policy "Admins manage Duffel orders" on public.duffel_orders for all using (public.is_admin()) with check (public.is_admin())';
    execute 'drop policy if exists "Admins read flight audit logs" on public.audit_logs';
    execute 'create policy "Admins read flight audit logs" on public.audit_logs for select using (public.is_admin())';
  end if;
end;
$$;
