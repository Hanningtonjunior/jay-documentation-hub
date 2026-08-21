-- Additive staging product-correction schema.
-- Preserves UUID primary keys, existing invoice numbers and every historical record.

create sequence if not exists public.invoice_customer_number_seq
  start with 111 minvalue 111 no cycle;

create or replace function public.invoice_prefix_ordinal(p_prefix text)
returns bigint
language plpgsql
immutable
strict
as $$
declare
  v_result bigint := 0;
  v_index integer;
  v_character integer;
begin
  if p_prefix !~ '^[A-Z]+$' then
    raise exception 'Invalid invoice prefix.';
  end if;
  for v_index in 1..length(p_prefix) loop
    v_character := ascii(substr(p_prefix, v_index, 1)) - 64;
    v_result := (v_result * 26) + v_character;
  end loop;
  return v_result;
end;
$$;

create or replace function public.invoice_alpha_prefix(p_ordinal bigint)
returns text
language plpgsql
immutable
strict
as $$
declare
  v_value bigint := p_ordinal;
  v_result text := '';
begin
  if v_value < 1 then raise exception 'Invoice prefix ordinal must be positive.'; end if;
  while v_value > 0 loop
    v_value := v_value - 1;
    v_result := chr(65 + mod(v_value, 26)::integer) || v_result;
    v_value := v_value / 26;
  end loop;
  return v_result;
end;
$$;

create or replace function public.format_invoice_number(p_sequence_value bigint)
returns text
language sql
immutable
strict
as $$
  select public.invoice_alpha_prefix(((p_sequence_value - 1) / 99999) + 1)
    || '0000JAY'
    || lpad((((p_sequence_value - 1) % 99999) + 1)::text, 5, '0');
$$;

do $$
declare
  v_max bigint;
begin
  select max(
    (public.invoice_prefix_ordinal(substring(invoice_number from '^([A-Z]+)0000JAY')) - 1) * 99999
    + substring(invoice_number from '([0-9]{5})$')::bigint
  ) into v_max
  from public.invoices
  where invoice_number ~ '^[A-Z]+0000JAY[0-9]{5}$';

  if coalesce(v_max, 0) >= 111 then
    perform setval('public.invoice_customer_number_seq', v_max, true);
  else
    perform setval('public.invoice_customer_number_seq', 111, false);
  end if;
end $$;

create or replace function public.assign_invoice_number()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.invoice_number is null then
    new.invoice_number := public.format_invoice_number(
      nextval('public.invoice_customer_number_seq')
    );
  end if;
  return new;
end;
$$;

drop trigger if exists assign_invoice_number on public.invoices;
create trigger assign_invoice_number
before insert on public.invoices
for each row execute function public.assign_invoice_number();

create or replace function public.preserve_invoice_number()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.invoice_number is not null and new.invoice_number is distinct from old.invoice_number then
    raise exception 'Issued invoice numbers are immutable.';
  end if;
  return new;
end;
$$;

drop trigger if exists preserve_invoice_number on public.invoices;
create trigger preserve_invoice_number
before update of invoice_number on public.invoices
for each row execute function public.preserve_invoice_number();

alter table public.invoices add column if not exists payment_status text not null default 'pending';
alter table public.invoices add column if not exists invoice_status text not null default 'draft';
alter table public.invoices add column if not exists issued_at timestamptz;

alter table public.flight_bookings add column if not exists payment_status text not null default 'pending';
alter table public.flight_bookings add column if not exists booking_status text not null default 'payment_pending';
alter table public.flight_bookings add column if not exists ticket_status text not null default 'not_issued';
alter table public.flight_bookings add column if not exists price_snapshot jsonb not null default '{}';
alter table public.flight_bookings add column if not exists customer_price_snapshot jsonb not null default '{}';
alter table public.flight_bookings add column if not exists preference_payload jsonb not null default '[]';
alter table public.flight_bookings add column if not exists confirmed_ancillary_payload jsonb not null default '[]';
alter table public.flight_bookings add column if not exists fare_condition_snapshot jsonb not null default '{}';
alter table public.flight_bookings add column if not exists accepted_policy_version text;
alter table public.flight_bookings add column if not exists accepted_policy_at timestamptz;

alter table public.invoices drop constraint if exists invoices_payment_status_check;
alter table public.invoices add constraint invoices_payment_status_check
  check (payment_status in ('pending','processing','paid','failed','refund_pending','partially_refunded','refunded'));
alter table public.invoices drop constraint if exists invoices_invoice_status_check;
alter table public.invoices add constraint invoices_invoice_status_check
  check (invoice_status in ('draft','issued','void','credited'));
alter table public.flight_bookings drop constraint if exists flight_bookings_payment_status_check;
alter table public.flight_bookings add constraint flight_bookings_payment_status_check
  check (payment_status in ('pending','processing','paid','failed','refund_pending','partially_refunded','refunded'));
alter table public.flight_bookings drop constraint if exists flight_bookings_booking_status_check;
alter table public.flight_bookings add constraint flight_bookings_booking_status_check
  check (booking_status in ('draft','payment_pending','order_processing','booked','booking_failed','manual_review','cancelled'));
alter table public.flight_bookings drop constraint if exists flight_bookings_ticket_status_check;
alter table public.flight_bookings add constraint flight_bookings_ticket_status_check
  check (ticket_status in ('not_issued','pending','ticketed','voided','refunded'));

update public.flight_bookings booking
set payment_status = case
  when exists (select 1 from public.payments payment where payment.flight_booking_id = booking.id and payment.status = 'refunded') then 'refunded'
  when exists (select 1 from public.payments payment where payment.flight_booking_id = booking.id and payment.status = 'partially_refunded') then 'partially_refunded'
  when exists (select 1 from public.payments payment where payment.flight_booking_id = booking.id and payment.status = 'paid') then 'paid'
  when booking.status = 'failed' then 'failed'
  else 'pending'
end,
booking_status = case
  when booking.status in ('booked','ticketed') then 'booked'
  when booking.status = 'booking_processing' then 'order_processing'
  when booking.status in ('payment_received_booking_pending','booking_retryable') then 'manual_review'
  when booking.status in ('cancelled','refunded') then 'cancelled'
  when booking.status = 'failed' then 'booking_failed'
  else 'payment_pending'
end,
ticket_status = case
  when coalesce(array_length(booking.ticket_numbers, 1), 0) > 0 then 'ticketed'
  when booking.status in ('booked','ticketed') then 'pending'
  when booking.status = 'refunded' then 'refunded'
  else 'not_issued'
end;

update public.invoices invoice
set payment_status = case
  when invoice.status = 'refunded' then 'refunded'
  when invoice.status = 'partially_refunded' then 'partially_refunded'
  when invoice.status in ('paid','booked','ticketed') then 'paid'
  when invoice.status = 'payment_failed' then 'failed'
  else 'pending'
end,
invoice_status = case
  when invoice.status in ('booked','ticketed') then 'issued'
  when invoice.status = 'void' then 'void'
  else 'draft'
end,
issued_at = case when invoice.status in ('booked','ticketed') then coalesce(invoice.updated_at, invoice.created_at) else issued_at end;

create table if not exists public.booking_artifacts (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid not null references public.flight_bookings(id) on delete restrict,
  invoice_id uuid references public.invoices(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  artifact_type text not null,
  status text not null default 'available',
  public_reference text,
  content jsonb not null default '{}',
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint booking_artifacts_type_check check (artifact_type in ('invoice','booking_confirmation','itinerary','e_ticket')),
  constraint booking_artifacts_status_check check (status in ('pending','available','voided','refunded')),
  unique (booking_id, artifact_type)
);

create table if not exists public.refundability_rules (
  id uuid primary key default uuid_generate_v4(),
  origin text,
  destination text,
  carrier text,
  cabin_class text,
  fare_class text,
  travel_start_date date,
  travel_end_date date,
  booking_window_min_days integer,
  booking_window_max_days integer,
  supplier_refundable boolean,
  supplier_cancellation_penalty numeric(12,2),
  supplier_change_allowed boolean,
  supplier_change_fee numeric(12,2),
  supplier_currency text,
  jay_service_fee_refundable boolean not null default false,
  jay_goodwill_risk_accepted boolean not null default false,
  platform_risk_classification text not null default 'standard',
  priority integer not null default 100,
  effective_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'draft',
  customer_explanation text not null,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint refundability_rules_status_check check (status in ('draft','active','archived')),
  constraint refundability_rules_risk_check check (platform_risk_classification in ('standard','elevated','restricted','manual_review')),
  constraint refundability_rules_dates_check check (travel_end_date is null or travel_start_date is null or travel_end_date >= travel_start_date),
  constraint refundability_rules_effective_check check (expires_at is null or expires_at > effective_at),
  constraint refundability_rules_booking_window_check check (
    booking_window_min_days is null or booking_window_max_days is null or booking_window_max_days >= booking_window_min_days
  ),
  constraint refundability_rules_goodwill_check check (
    supplier_refundable is distinct from false or jay_service_fee_refundable = false or jay_goodwill_risk_accepted = true
  )
);

create table if not exists public.policy_versions (
  id uuid primary key default uuid_generate_v4(),
  slug text not null,
  title text not null,
  version text not null,
  status text not null default 'draft',
  effective_at timestamptz,
  published_at timestamptz,
  archived_at timestamptz,
  requires_legal_review boolean not null default true,
  content_reference text not null,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint policy_versions_status_check check (status in ('draft','published','archived')),
  unique (slug, version)
);

create unique index if not exists policy_versions_one_published_uidx
  on public.policy_versions(slug) where status = 'published';

insert into public.policy_versions (slug, title, version, status, effective_at, published_at, content_reference)
values
  ('booking-ticketing','Booking and Ticketing Policy','2026.08-v1','published',now(),now(),'code:policies/booking-ticketing'),
  ('pricing-taxes-service-fees','Pricing, Taxes and Service Fees Policy','2026.08-v1','published',now(),now(),'code:policies/pricing-taxes-service-fees'),
  ('payment','Payment Policy','2026.08-v1','published',now(),now(),'code:policies/payment'),
  ('cancellation-changes-refunds','Cancellation, Changes and Refund Policy','flight-checkout-2026-08-21-v1','published',now(),now(),'code:policies/cancellation-changes-refunds'),
  ('airline-supplier-terms','Airline and Supplier Terms Policy','2026.08-v1','published',now(),now(),'code:policies/airline-supplier-terms'),
  ('baggage-ancillaries','Baggage and Ancillary Services Policy','2026.08-v1','published',now(),now(),'code:policies/baggage-ancillaries'),
  ('travel-documents-responsibility','Travel Documents, Visa and Traveller Responsibility Policy','2026.08-v1','published',now(),now(),'code:policies/travel-documents-responsibility'),
  ('document-security-retention','Document Upload, Malware Scanning and Retention Policy','2026.08-v1','published',now(),now(),'code:policies/document-security-retention'),
  ('subscriptions-business-email','Subscription and Business Email Services Policy','2026.08-v1','published',now(),now(),'code:policies/subscriptions-business-email'),
  ('privacy','Privacy Policy','2026.08-v1','published',now(),now(),'code:policies/privacy'),
  ('cookies','Cookie Policy','2026.08-v1','published',now(),now(),'code:policies/cookies'),
  ('terms','Terms of Service','2026.08-v1','published',now(),now(),'code:policies/terms'),
  ('complaints-support','Complaints and Customer Support Procedure','2026.08-v1','published',now(),now(),'code:policies/complaints-support'),
  ('accessibility','Accessibility Statement','2026.08-v1','published',now(),now(),'code:policies/accessibility')
on conflict (slug, version) do nothing;

create table if not exists public.refund_calculations (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid not null references public.flight_bookings(id) on delete restrict,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  payment_id uuid references public.payments(id) on delete restrict,
  supplier_returned_amount numeric(12,2) not null default 0,
  supplier_penalty_amount numeric(12,2) not null default 0,
  third_party_nonrefundable_amount numeric(12,2) not null default 0,
  jay_nonrefundable_service_fee_amount numeric(12,2) not null default 0,
  customer_refund_amount numeric(12,2) not null default 0,
  currency text not null,
  status text not null default 'draft',
  rule_id uuid references public.refundability_rules(id) on delete set null,
  calculation_snapshot jsonb not null default '{}',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint refund_calculations_amounts_check check (
    supplier_returned_amount >= 0 and supplier_penalty_amount >= 0 and
    third_party_nonrefundable_amount >= 0 and jay_nonrefundable_service_fee_amount >= 0 and
    customer_refund_amount >= 0
  ),
  constraint refund_calculations_status_check check (status in ('draft','approved','submitted','confirmed','rejected'))
);

create table if not exists public.credit_notes (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  refund_calculation_id uuid references public.refund_calculations(id) on delete restrict,
  credit_note_number text not null unique,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null,
  status text not null default 'issued' check (status in ('issued','void')),
  reason text not null,
  issued_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists refundability_rules_matching_idx
  on public.refundability_rules(status, priority, carrier, origin, destination, effective_at);
create index if not exists booking_artifacts_user_idx
  on public.booking_artifacts(user_id, created_at desc);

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
  select * into v_booking from public.flight_bookings
  where id = p_booking_id and stripe_session_id = p_stripe_session_id
  for update;
  if not found then raise exception 'Flight booking does not match the Stripe session.'; end if;
  if v_booking.customer_amount_minor <> p_amount_minor then raise exception 'Stripe amount does not match the trusted booking amount.'; end if;
  if upper(v_booking.currency) <> upper(p_currency) then raise exception 'Stripe currency does not match the trusted booking currency.'; end if;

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
    status = 'paid', raw_payment = excluded.raw_payment, updated_at = now();

  update public.invoices set
    status = 'paid', payment_status = 'paid', stripe_payment_intent_id = p_stripe_payment_intent_id
  where id = v_booking.invoice_id;
  update public.flight_bookings set
    stripe_payment_intent_id = p_stripe_payment_intent_id,
    payment_status = 'paid',
    booking_status = case when duffel_order_id is null then 'payment_pending' else booking_status end,
    status = case when duffel_order_id is null then 'payment_received_booking_pending' else status end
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
    status = 'booking_processing', booking_status = 'order_processing',
    booking_attempt_count = booking_attempt_count + 1, last_booking_attempt_at = now()
  where id = p_booking_id and duffel_order_id is null and payment_status = 'paid'
    and booking_status in ('payment_pending','booking_failed','manual_review');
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
  v_invoice public.invoices%rowtype;
  v_ticket_status text;
begin
  select * into v_booking from public.flight_bookings where id = p_booking_id for update;
  if not found then raise exception 'Flight booking not found.'; end if;
  if v_booking.payment_status <> 'paid' then raise exception 'Verified payment is required before booking.'; end if;
  if v_booking.duffel_order_id is not null and v_booking.duffel_order_id <> p_duffel_order_id then
    raise exception 'Flight booking already references a different Duffel order.';
  end if;
  select * into v_offer from public.duffel_offers where duffel_offer_id = v_booking.duffel_offer_id;
  v_ticket_status := case when coalesce(array_length(p_ticket_numbers, 1), 0) > 0 then 'ticketed' else 'pending' end;

  update public.flight_bookings set
    duffel_order_id = p_duffel_order_id, booking_reference = p_booking_reference,
    ticket_numbers = coalesce(p_ticket_numbers, '{}'), flight_numbers = coalesce(p_flight_numbers, '{}'),
    operating_carriers = coalesce(p_operating_carriers, '{}'), airline = p_airline,
    origin = p_origin, destination = p_destination, departure = p_departure, arrival = p_arrival,
    status = case when v_ticket_status = 'ticketed' then 'ticketed' else 'booked' end,
    booking_status = 'booked', ticket_status = v_ticket_status,
    raw_order = p_raw_order, raw_offer = p_raw_offer,
    confirmed_ancillary_payload = coalesce(p_raw_order->'services', '[]'::jsonb), booking_error = null
  where id = p_booking_id returning * into v_booking;

  insert into public.duffel_orders (
    user_id, quote_id, offer_id, invoice_id, flight_booking_id, stripe_session_id,
    duffel_order_id, booking_reference, ticket_numbers, status, passenger_payload, raw_order, error
  ) values (
    v_booking.user_id, v_offer.quote_id, v_offer.id, v_booking.invoice_id, v_booking.id,
    v_booking.stripe_session_id, p_duffel_order_id, p_booking_reference,
    coalesce(p_ticket_numbers, '{}'), p_order_status, v_booking.passenger_payload, p_raw_order, null
  ) on conflict (flight_booking_id) do update set
    duffel_order_id = excluded.duffel_order_id, booking_reference = excluded.booking_reference,
    ticket_numbers = excluded.ticket_numbers, status = excluded.status,
    raw_order = excluded.raw_order, error = null, updated_at = now();

  update public.invoices set
    status = 'issued', payment_status = 'paid', invoice_status = 'issued', issued_at = coalesce(issued_at, now())
  where id = v_booking.invoice_id returning * into v_invoice;

  insert into public.booking_artifacts (booking_id, invoice_id, user_id, artifact_type, status, public_reference, content, issued_at)
  values
    (v_booking.id, v_booking.invoice_id, v_booking.user_id, 'invoice', 'available', v_invoice.invoice_number,
      jsonb_build_object('invoiceNumber', v_invoice.invoice_number, 'currency', v_booking.currency, 'customerTotal', v_booking.customer_amount), now()),
    (v_booking.id, v_booking.invoice_id, v_booking.user_id, 'booking_confirmation', 'available', p_booking_reference,
      jsonb_build_object('bookingReference', p_booking_reference, 'airline', p_airline), now()),
    (v_booking.id, v_booking.invoice_id, v_booking.user_id, 'itinerary', 'available', p_booking_reference,
      jsonb_build_object('origin', p_origin, 'destination', p_destination, 'departure', p_departure, 'arrival', p_arrival, 'flightNumbers', p_flight_numbers), now())
  on conflict (booking_id, artifact_type) do update set
    status = excluded.status, public_reference = excluded.public_reference,
    content = excluded.content, issued_at = excluded.issued_at, updated_at = now();

  if v_ticket_status = 'ticketed' then
    insert into public.booking_artifacts (booking_id, invoice_id, user_id, artifact_type, status, public_reference, content, issued_at)
    values (v_booking.id, v_booking.invoice_id, v_booking.user_id, 'e_ticket', 'available', p_booking_reference,
      jsonb_build_object('bookingReference', p_booking_reference, 'ticketNumbers', p_ticket_numbers), now())
    on conflict (booking_id, artifact_type) do update set
      status = excluded.status, public_reference = excluded.public_reference,
      content = excluded.content, issued_at = excluded.issued_at, updated_at = now();
  end if;

  insert into public.notifications (user_id, type, title, message, entity_table, entity_id)
  values (v_booking.user_id, 'flight_booking_confirmed', 'Flight booking confirmed',
    case when p_booking_reference is not null then 'Your airline booking reference is ' || p_booking_reference || '.' else 'Your airline order has been confirmed.' end,
    'flight_bookings', v_booking.id)
  on conflict (type, entity_table, entity_id) where entity_id is not null do nothing;
  return to_jsonb(v_booking);
end;
$$;

revoke all on function public.invoice_prefix_ordinal(text) from public, anon, authenticated;
revoke all on function public.invoice_alpha_prefix(bigint) from public, anon, authenticated;
revoke all on function public.format_invoice_number(bigint) from public, anon, authenticated;
revoke all on function public.record_flight_payment(uuid, text, text, text, bigint, text, jsonb) from public, anon, authenticated;
revoke all on function public.claim_flight_booking(uuid) from public, anon, authenticated;
revoke all on function public.complete_flight_booking(uuid, text, text, text[], text[], text[], text, text, text, timestamptz, timestamptz, text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.record_flight_payment(uuid, text, text, text, bigint, text, jsonb) to service_role;
grant execute on function public.claim_flight_booking(uuid) to service_role;
grant execute on function public.complete_flight_booking(uuid, text, text, text[], text[], text[], text, text, text, timestamptz, timestamptz, text, text, jsonb, jsonb) to service_role;

alter table public.booking_artifacts enable row level security;
alter table public.refundability_rules enable row level security;
alter table public.policy_versions enable row level security;
alter table public.refund_calculations enable row level security;
alter table public.credit_notes enable row level security;

drop policy if exists "Users read own booking artifacts" on public.booking_artifacts;
create policy "Users read own booking artifacts" on public.booking_artifacts for select using (auth.uid() = user_id);
drop policy if exists "Admins manage booking artifacts" on public.booking_artifacts;
create policy "Admins manage booking artifacts" on public.booking_artifacts for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage refundability rules" on public.refundability_rules;
create policy "Admins manage refundability rules" on public.refundability_rules for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Published policy versions are public" on public.policy_versions;
create policy "Published policy versions are public" on public.policy_versions for select using (status = 'published');
drop policy if exists "Admins manage policy versions" on public.policy_versions;
create policy "Admins manage policy versions" on public.policy_versions for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage refund calculations" on public.refund_calculations;
create policy "Admins manage refund calculations" on public.refund_calculations for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins manage credit notes" on public.credit_notes;
create policy "Admins manage credit notes" on public.credit_notes for all using (public.is_admin()) with check (public.is_admin());

drop trigger if exists set_booking_artifacts_updated_at on public.booking_artifacts;
create trigger set_booking_artifacts_updated_at before update on public.booking_artifacts
for each row execute function public.set_updated_at();
drop trigger if exists set_refundability_rules_updated_at on public.refundability_rules;
create trigger set_refundability_rules_updated_at before update on public.refundability_rules
for each row execute function public.set_updated_at();
drop trigger if exists set_policy_versions_updated_at on public.policy_versions;
create trigger set_policy_versions_updated_at before update on public.policy_versions
for each row execute function public.set_updated_at();

insert into public.booking_artifacts (booking_id, invoice_id, user_id, artifact_type, status, public_reference, content, issued_at)
select booking.id, booking.invoice_id, booking.user_id, 'itinerary', 'available', booking.booking_reference,
  jsonb_build_object('origin', booking.origin, 'destination', booking.destination, 'departure', booking.departure, 'arrival', booking.arrival, 'flightNumbers', booking.flight_numbers),
  coalesce(booking.updated_at, booking.created_at)
from public.flight_bookings booking
where booking.duffel_order_id is not null
on conflict (booking_id, artifact_type) do nothing;

insert into public.booking_artifacts (booking_id, invoice_id, user_id, artifact_type, status, public_reference, content, issued_at)
select booking.id, booking.invoice_id, booking.user_id, 'e_ticket', 'available', booking.booking_reference,
  jsonb_build_object('bookingReference', booking.booking_reference, 'ticketNumbers', booking.ticket_numbers),
  coalesce(booking.updated_at, booking.created_at)
from public.flight_bookings booking
where coalesce(array_length(booking.ticket_numbers, 1), 0) > 0
on conflict (booking_id, artifact_type) do nothing;
