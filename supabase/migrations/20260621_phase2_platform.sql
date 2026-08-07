alter type lead_status add value if not exists 'Closed';

alter table flight_requests add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table flight_requests add column if not exists assigned_admin uuid references profiles(id) on delete set null;
alter table flight_requests add column if not exists follow_up_date date;
alter table flight_requests add column if not exists estimated_value numeric(10,2) default 0;

alter table visa_requests add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table visa_requests add column if not exists assigned_admin uuid references profiles(id) on delete set null;
alter table visa_requests add column if not exists follow_up_date date;
alter table visa_requests add column if not exists estimated_value numeric(10,2) default 0;

alter table consultations add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table consultations add column if not exists assigned_admin uuid references profiles(id) on delete set null;
alter table consultations add column if not exists follow_up_date date;
alter table consultations add column if not exists estimated_value numeric(10,2) default 0;

alter table contact_messages add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table contact_messages add column if not exists assigned_admin uuid references profiles(id) on delete set null;
alter table contact_messages add column if not exists follow_up_date date;
alter table contact_messages add column if not exists estimated_value numeric(10,2) default 0;

create table if not exists crm_tasks (
  id uuid primary key default uuid_generate_v4(),
  lead_table text not null,
  lead_id uuid not null,
  title text not null,
  description text,
  due_date date,
  assigned_admin uuid references profiles(id) on delete set null,
  is_complete boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_table text not null,
  entity_id uuid,
  metadata jsonb not null default '{}',
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_table text,
  request_id uuid,
  document_type text not null,
  file_name text not null,
  file_path text not null,
  mime_type text not null,
  file_size integer not null,
  status text not null default 'Uploaded',
  created_at timestamptz not null default now()
);

create table if not exists hotel_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  destination text not null,
  check_in date not null,
  check_out date not null,
  guests integer not null default 1,
  budget text,
  notes text,
  status lead_status not null default 'New',
  tags text[] not null default '{}',
  internal_notes text,
  assigned_admin uuid references profiles(id) on delete set null,
  follow_up_date date,
  estimated_value numeric(10,2) default 0,
  created_at timestamptz not null default now()
);

create table if not exists hotel_recommendations (
  id uuid primary key default uuid_generate_v4(),
  hotel_request_id uuid not null references hotel_requests(id) on delete cascade,
  hotel_name text not null,
  location text,
  nightly_rate text,
  booking_url text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists advisor_leads (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  trip_type text not null,
  destination text,
  travel_dates text,
  budget text,
  notes text,
  status lead_status not null default 'New',
  tags text[] not null default '{}',
  internal_notes text,
  assigned_admin uuid references profiles(id) on delete set null,
  follow_up_date date,
  estimated_value numeric(10,2) default 0,
  created_at timestamptz not null default now()
);

create table if not exists duffel_quotes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  search_payload jsonb not null,
  status text not null default 'quoted',
  created_at timestamptz not null default now()
);

create table if not exists duffel_offers (
  id uuid primary key default uuid_generate_v4(),
  quote_id uuid references duffel_quotes(id) on delete cascade,
  duffel_offer_id text not null,
  airline text,
  total_amount numeric(10,2),
  currency text,
  cabin_class text,
  raw_offer jsonb not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists duffel_orders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  quote_id uuid references duffel_quotes(id) on delete set null,
  offer_id uuid references duffel_offers(id) on delete set null,
  duffel_order_id text,
  status text not null default 'pending',
  passenger_payload jsonb not null default '[]',
  raw_order jsonb,
  created_at timestamptz not null default now()
);

create table if not exists invoices (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  description text not null,
  amount numeric(10,2) not null,
  currency text not null default 'usd',
  status text not null default 'open',
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  due_date date,
  created_at timestamptz not null default now()
);

create table if not exists payment_history (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  invoice_id uuid references invoices(id) on delete set null,
  consultation_id uuid references consultations(id) on delete set null,
  amount numeric(10,2) not null,
  currency text not null default 'usd',
  status text not null,
  provider text not null default 'stripe',
  provider_reference text,
  created_at timestamptz not null default now()
);

alter table crm_tasks enable row level security;
alter table audit_logs enable row level security;
alter table documents enable row level security;
alter table hotel_requests enable row level security;
alter table hotel_recommendations enable row level security;
alter table advisor_leads enable row level security;
alter table duffel_quotes enable row level security;
alter table duffel_offers enable row level security;
alter table duffel_orders enable row level security;
alter table invoices enable row level security;
alter table payment_history enable row level security;

create policy "Users manage own documents" on documents for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users view own invoices" on invoices for select using (auth.uid() = user_id);
create policy "Users view own payments" on payment_history for select using (auth.uid() = user_id);
create policy "Users view own flight requests" on flight_requests for select using (auth.uid() = user_id);
create policy "Users view own visa requests" on visa_requests for select using (auth.uid() = user_id);
create policy "Users view own consultations" on consultations for select using (auth.uid() = user_id);
create policy "Users view own hotel requests" on hotel_requests for select using (auth.uid() = user_id);
create policy "Users view own advisor leads" on advisor_leads for select using (auth.uid() = user_id);

create policy "Authenticated admins manage crm tasks" on crm_tasks for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins read audit logs" on audit_logs for select using (auth.role() = 'authenticated');
create policy "Authenticated admins manage documents" on documents for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage hotel requests" on hotel_requests for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage hotel recommendations" on hotel_recommendations for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage advisor leads" on advisor_leads for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage duffel quotes" on duffel_quotes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage duffel offers" on duffel_offers for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage duffel orders" on duffel_orders for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage invoices" on invoices for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage payments" on payment_history for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'document-vault',
  'document-vault',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set public = false, file_size_limit = 10485760;
