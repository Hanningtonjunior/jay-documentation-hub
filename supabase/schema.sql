create extension if not exists "uuid-ossp";

create type lead_status as enum ('New', 'Contacted', 'Qualified', 'Converted', 'Closed');
create type publish_status as enum ('draft', 'published');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'customer',
  created_at timestamptz not null default now()
);

create table services (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  slug text unique not null,
  description text not null,
  pricing text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table flight_requests (
  id uuid primary key default uuid_generate_v4(),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  departure_city text not null,
  destination_city text not null,
  travel_date date not null,
  return_date date,
  passengers integer not null default 1,
  notes text,
  status lead_status not null default 'New',
  tags text[] not null default '{}',
  internal_notes text,
  created_at timestamptz not null default now()
);

create table visa_requests (
  id uuid primary key default uuid_generate_v4(),
  nationality text not null,
  destination_country text not null,
  purpose_of_travel text not null,
  travel_date date not null,
  email text not null,
  phone text not null,
  notes text,
  status lead_status not null default 'New',
  tags text[] not null default '{}',
  internal_notes text,
  created_at timestamptz not null default now()
);

create table consultations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text not null,
  phone text not null,
  topic text not null,
  preferred_date date not null,
  notes text,
  fee_usd numeric(10,2),
  payment_status text not null default 'pending',
  stripe_session_id text,
  status lead_status not null default 'New',
  tags text[] not null default '{}',
  internal_notes text,
  created_at timestamptz not null default now()
);

create table contact_messages (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  status lead_status not null default 'New',
  tags text[] not null default '{}',
  internal_notes text,
  created_at timestamptz not null default now()
);

create table blog_posts (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  slug text unique not null,
  excerpt text not null,
  content text not null,
  category text not null,
  status publish_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table testimonials (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  location text,
  quote text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table faq_items (
  id uuid primary key default uuid_generate_v4(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table services enable row level security;
alter table flight_requests enable row level security;
alter table visa_requests enable row level security;
alter table consultations enable row level security;
alter table contact_messages enable row level security;
alter table blog_posts enable row level security;
alter table testimonials enable row level security;
alter table faq_items enable row level security;

create policy "Public can read active services" on services for select using (is_active = true);
create policy "Public can read published posts" on blog_posts for select using (status = 'published');
create policy "Public can read active testimonials" on testimonials for select using (is_active = true);
create policy "Public can read active faqs" on faq_items for select using (is_active = true);

create policy "Authenticated admins manage services" on services for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage flight requests" on flight_requests for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage visa requests" on visa_requests for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage consultations" on consultations for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage contact messages" on contact_messages for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage blog posts" on blog_posts for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage testimonials" on testimonials for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "Authenticated admins manage faqs" on faq_items for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
