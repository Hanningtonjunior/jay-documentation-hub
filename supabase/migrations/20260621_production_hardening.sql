create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from profiles
    where id = auth.uid()
      and role in ('admin', 'owner')
  );
$$;

alter type lead_status add value if not exists 'Closed';

alter table profiles enable row level security;
alter table services enable row level security;
alter table flight_requests enable row level security;
alter table visa_requests enable row level security;
alter table consultations enable row level security;
alter table contact_messages enable row level security;
alter table blog_posts enable row level security;
alter table testimonials enable row level security;
alter table faq_items enable row level security;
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

drop policy if exists "Authenticated admins manage services" on services;
drop policy if exists "Authenticated admins manage flight requests" on flight_requests;
drop policy if exists "Authenticated admins manage visa requests" on visa_requests;
drop policy if exists "Authenticated admins manage consultations" on consultations;
drop policy if exists "Authenticated admins manage contact messages" on contact_messages;
drop policy if exists "Authenticated admins manage blog posts" on blog_posts;
drop policy if exists "Authenticated admins manage testimonials" on testimonials;
drop policy if exists "Authenticated admins manage faqs" on faq_items;
drop policy if exists "Authenticated admins manage crm tasks" on crm_tasks;
drop policy if exists "Authenticated admins read audit logs" on audit_logs;
drop policy if exists "Authenticated admins manage documents" on documents;
drop policy if exists "Authenticated admins manage hotel requests" on hotel_requests;
drop policy if exists "Authenticated admins manage hotel recommendations" on hotel_recommendations;
drop policy if exists "Authenticated admins manage advisor leads" on advisor_leads;
drop policy if exists "Authenticated admins manage duffel quotes" on duffel_quotes;
drop policy if exists "Authenticated admins manage duffel offers" on duffel_offers;
drop policy if exists "Authenticated admins manage duffel orders" on duffel_orders;
drop policy if exists "Authenticated admins manage invoices" on invoices;
drop policy if exists "Authenticated admins manage payments" on payment_history;

create policy "Users read own profile" on profiles for select using (auth.uid() = id);
create policy "Admins manage profiles" on profiles for all using (public.is_admin()) with check (public.is_admin());

create policy "Admins manage services" on services for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage flight requests" on flight_requests for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage visa requests" on visa_requests for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage consultations" on consultations for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage contact messages" on contact_messages for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage blog posts" on blog_posts for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage testimonials" on testimonials for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage faqs" on faq_items for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage crm tasks" on crm_tasks for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins read audit logs" on audit_logs for select using (public.is_admin());
create policy "Admins manage documents" on documents for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage hotel requests" on hotel_requests for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage hotel recommendations" on hotel_recommendations for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage advisor leads" on advisor_leads for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage duffel quotes" on duffel_quotes for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage duffel offers" on duffel_offers for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage duffel orders" on duffel_orders for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage invoices" on invoices for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage payments" on payment_history for all using (public.is_admin()) with check (public.is_admin());

create policy "Users insert own storage documents"
on storage.objects for insert
with check (
  bucket_id = 'document-vault'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "Users read own storage documents"
on storage.objects for select
using (
  bucket_id = 'document-vault'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "Admins manage document vault objects"
on storage.objects for all
using (bucket_id = 'document-vault' and public.is_admin())
with check (bucket_id = 'document-vault' and public.is_admin());
