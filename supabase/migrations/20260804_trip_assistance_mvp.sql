-- Jay Visa & Insurance Assistance MVP. Apply after existing platform migrations.
-- All document files stay in the existing private document-vault bucket.

create table if not exists travellers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  relationship text not null default 'PRIMARY',
  legal_first_name text not null,
  middle_name text,
  last_name text not null,
  date_of_birth date,
  gender text,
  nationality text,
  country_of_birth text,
  city_of_birth text,
  marital_status text,
  passport_number text,
  passport_issuing_country text,
  passport_issue_date date,
  passport_expiry_date date,
  passport_place_of_issue text,
  residence_country text,
  residence_status text,
  residence_permit_number text,
  residence_expiry_date date,
  phone text,
  address text,
  employment_status text,
  employer text,
  occupation text,
  monthly_income numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists trips (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  primary_traveller_id uuid references travellers(id) on delete set null,
  destination_country text,
  origin_country text,
  departure_date date,
  return_date date,
  purpose text,
  status text not null default 'DRAFT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table documents add column if not exists traveller_id uuid references travellers(id) on delete set null;
alter table documents add column if not exists trip_id uuid references trips(id) on delete set null;
alter table documents add column if not exists document_number text;
alter table documents add column if not exists issue_date date;
alter table documents add column if not exists expiry_date date;
alter table documents add column if not exists verification_status text not null default 'UNVERIFIED';
alter table documents add column if not exists notes text;

create table if not exists visa_rules (
  id uuid primary key default uuid_generate_v4(),
  passport_country text not null,
  residence_country text,
  destination_country text not null,
  travel_purpose text not null default 'TOURISM',
  visa_status text not null check (visa_status in ('VISA_FREE','VISA_ON_ARRIVAL','EVISA','VISA_REQUIRED','MANUAL_REVIEW','UNKNOWN')),
  visa_type text,
  max_stay integer,
  processing_time_min integer,
  processing_time_max integer,
  insurance_required boolean not null default false,
  source_name text,
  source_url text,
  verified_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists visa_rule_documents (
  id uuid primary key default uuid_generate_v4(),
  visa_rule_id uuid not null references visa_rules(id) on delete cascade,
  document_type text not null,
  required boolean not null default true,
  instructions text,
  sort_order integer not null default 0
);

create table if not exists visa_applications (
  id uuid primary key default uuid_generate_v4(),
  reference text not null unique default ('JAY-VISA-' || upper(substr(replace(uuid_generate_v4()::text, '-', ''), 1, 6))),
  user_id uuid not null references auth.users(id) on delete cascade,
  traveller_id uuid references travellers(id) on delete set null,
  trip_id uuid references trips(id) on delete set null,
  visa_rule_id uuid references visa_rules(id) on delete set null,
  destination_country text not null,
  visa_type text,
  travel_purpose text,
  departure_date date,
  return_date date,
  status text not null default 'DRAFT',
  assigned_admin uuid references profiles(id) on delete set null,
  payment_status text not null default 'PENDING',
  internal_notes text,
  customer_notes text,
  provider_reference text,
  submission_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists visa_application_documents (
  id uuid primary key default uuid_generate_v4(),
  visa_application_id uuid not null references visa_applications(id) on delete cascade,
  document_id uuid references documents(id) on delete set null,
  document_type text not null,
  required boolean not null default true,
  status text not null default 'MISSING',
  instructions text,
  created_at timestamptz not null default now()
);

create table if not exists case_actions (
  id uuid primary key default uuid_generate_v4(),
  visa_application_id uuid not null references visa_applications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_type text not null,
  document_type text,
  message text not null,
  status text not null default 'OPEN',
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists case_events (
  id uuid primary key default uuid_generate_v4(),
  visa_application_id uuid references visa_applications(id) on delete cascade,
  insurance_request_id uuid,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  customer_visible boolean not null default false,
  message text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists insurance_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid references trips(id) on delete set null,
  traveller_id uuid references travellers(id) on delete set null,
  destination_country text not null,
  residence_country text,
  departure_date date,
  return_date date,
  requested_coverage text,
  status text not null default 'DRAFT',
  provider_integration_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists insurance_quotes (
  id uuid primary key default uuid_generate_v4(),
  insurance_request_id uuid not null references insurance_requests(id) on delete cascade,
  provider_name text not null,
  plan_name text,
  coverage_summary text,
  amount numeric(12,2) not null,
  currency text not null default 'USD',
  status text not null default 'AVAILABLE',
  created_at timestamptz not null default now()
);

create table if not exists insurance_policies (
  id uuid primary key default uuid_generate_v4(),
  insurance_request_id uuid not null references insurance_requests(id) on delete cascade,
  insurance_quote_id uuid references insurance_quotes(id) on delete set null,
  provider_name text not null,
  policy_number text,
  document_id uuid references documents(id) on delete set null,
  status text not null default 'ISSUED',
  created_at timestamptz not null default now()
);

create table if not exists provider_integrations (
  id uuid primary key default uuid_generate_v4(),
  provider_name text not null,
  provider_type text not null check (provider_type in ('VISA','INSURANCE')),
  integration_mode text not null default 'MANUAL' check (integration_mode in ('MANUAL','API','PARTNER_PORTAL')),
  supported_countries text[] not null default '{}',
  is_active boolean not null default true,
  configuration_metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'insurance_requests_provider_integration_id_fkey') then
    alter table insurance_requests add constraint insurance_requests_provider_integration_id_fkey foreign key (provider_integration_id) references provider_integrations(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'case_events_insurance_request_id_fkey') then
    alter table case_events add constraint case_events_insurance_request_id_fkey foreign key (insurance_request_id) references insurance_requests(id) on delete cascade;
  end if;
end $$;

create index if not exists travellers_user_id_idx on travellers(user_id);
create index if not exists trips_user_id_idx on trips(user_id);
create index if not exists documents_trip_id_idx on documents(trip_id);
create index if not exists visa_rules_lookup_idx on visa_rules(passport_country, destination_country, travel_purpose) where is_active;
create index if not exists visa_applications_user_id_idx on visa_applications(user_id, created_at desc);
create index if not exists visa_application_status_idx on visa_applications(status, created_at desc);
create index if not exists insurance_requests_user_id_idx on insurance_requests(user_id, created_at desc);

alter table travellers enable row level security;
alter table trips enable row level security;
alter table visa_rules enable row level security;
alter table visa_rule_documents enable row level security;
alter table visa_applications enable row level security;
alter table visa_application_documents enable row level security;
alter table case_actions enable row level security;
alter table case_events enable row level security;
alter table insurance_requests enable row level security;
alter table insurance_quotes enable row level security;
alter table insurance_policies enable row level security;
alter table provider_integrations enable row level security;

-- Replace the earlier broad authenticated document policy. auth.role()='authenticated'
-- describes every signed-in customer, not an administrator.
drop policy if exists "Authenticated admins manage documents" on documents;
drop policy if exists "Users manage own documents" on documents;
create policy "Users manage own documents" on documents for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own travellers" on travellers;
drop policy if exists "Users manage own trips" on trips;
drop policy if exists "Users view active verified visa rules" on visa_rules;
drop policy if exists "Users view documents for visible rules" on visa_rule_documents;
drop policy if exists "Users manage own visa applications" on visa_applications;
drop policy if exists "Users view own visa checklists" on visa_application_documents;
drop policy if exists "Users view own case actions" on case_actions;
drop policy if exists "Users update own open case actions" on case_actions;
drop policy if exists "Users view own visible case events" on case_events;
drop policy if exists "Users manage own insurance requests" on insurance_requests;
drop policy if exists "Users view own quotes" on insurance_quotes;
drop policy if exists "Users view own policies" on insurance_policies;
create policy "Users manage own travellers" on travellers for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own trips" on trips for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users view active verified visa rules" on visa_rules for select using (is_active and verified_at is not null);
create policy "Users view documents for visible rules" on visa_rule_documents for select using (exists (select 1 from visa_rules r where r.id = visa_rule_id and r.is_active and r.verified_at is not null));
create policy "Users manage own visa applications" on visa_applications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users view own visa checklists" on visa_application_documents for select using (exists (select 1 from visa_applications a where a.id = visa_application_id and a.user_id = auth.uid()));
create policy "Users view own case actions" on case_actions for select using (auth.uid() = user_id);
create policy "Users update own open case actions" on case_actions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users view own visible case events" on case_events for select using (customer_visible and exists (select 1 from visa_applications a where a.id = visa_application_id and a.user_id = auth.uid()));
create policy "Users manage own insurance requests" on insurance_requests for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users view own quotes" on insurance_quotes for select using (exists (select 1 from insurance_requests r where r.id = insurance_request_id and r.user_id = auth.uid()));
create policy "Users view own policies" on insurance_policies for select using (exists (select 1 from insurance_requests r where r.id = insurance_request_id and r.user_id = auth.uid()));

-- Admin routes use the service-role client only after requireAdmin() server-side authorization.
