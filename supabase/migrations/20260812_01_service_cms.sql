-- Complete service publishing model and idempotent launch catalogue.

alter table public.services add column if not exists summary text;
alter table public.services add column if not exists full_description text;
alter table public.services add column if not exists image_url text;
alter table public.services add column if not exists icon_name text;
alter table public.services add column if not exists price_mode text not null default 'quote';
alter table public.services add column if not exists starting_price numeric(12,2);
alter table public.services add column if not exists currency text not null default 'USD';
alter table public.services add column if not exists turnaround_time text;
alter table public.services add column if not exists cta_label text not null default 'Request service';
alter table public.services add column if not exists cta_href text;
alter table public.services add column if not exists status text not null default 'draft';
alter table public.services add column if not exists seo_title text;
alter table public.services add column if not exists seo_description text;
alter table public.services add column if not exists display_order integer not null default 0;
alter table public.services add column if not exists archived_at timestamptz;
alter table public.services add column if not exists updated_at timestamptz not null default now();

-- Preserve existing CMS edits while upgrading legacy launch slugs in place.
update public.services set slug = 'flights', title = 'Flights'
where slug = 'flight-booking' and not exists (select 1 from public.services where slug = 'flights');
update public.services set slug = 'hotels', title = 'Hotels'
where slug = 'hotel-reservations' and not exists (select 1 from public.services where slug = 'hotels');
update public.services set slug = 'documentation-support', title = 'Documentation Support'
where slug = 'document-processing' and not exists (select 1 from public.services where slug = 'documentation-support');
update public.services set slug = 'residency-immigration-guidance', title = 'Residency & Immigration Guidance'
where slug = 'residency-guidance' and not exists (select 1 from public.services where slug = 'residency-immigration-guidance');
update public.services set slug = 'consultations', title = 'Consultations'
where slug = 'travel-consultations' and not exists (select 1 from public.services where slug = 'consultations');

update public.services
set summary = coalesce(nullif(summary, ''), description),
    full_description = coalesce(nullif(full_description, ''), description),
    status = case when is_active then 'published' else 'draft' end,
    cta_href = coalesce(nullif(cta_href, ''), '/contact')
where summary is null
   or full_description is null
   or cta_href is null
   or status not in ('draft', 'published', 'unpublished', 'archived');

alter table public.services drop constraint if exists services_status_check;
alter table public.services add constraint services_status_check
  check (status in ('draft', 'published', 'unpublished', 'archived'));
alter table public.services drop constraint if exists services_price_mode_check;
alter table public.services add constraint services_price_mode_check
  check (price_mode in ('quote', 'fixed', 'starting_at', 'free'));
alter table public.services drop constraint if exists services_starting_price_check;
alter table public.services add constraint services_starting_price_check
  check (starting_price is null or starting_price >= 0);
alter table public.services drop constraint if exists services_currency_check;
alter table public.services add constraint services_currency_check
  check (currency ~ '^[A-Z]{3}$');
alter table public.services drop constraint if exists services_slug_check;
alter table public.services add constraint services_slug_check
  check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');

create or replace function public.sync_service_publication()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  new.is_active = new.status = 'published';
  if new.status = 'archived' and new.archived_at is null then
    new.archived_at = now();
  elsif new.status <> 'archived' then
    new.archived_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_service_publication on public.services;
create trigger sync_service_publication
before insert or update on public.services
for each row execute function public.sync_service_publication();

create index if not exists services_public_display_idx
  on public.services (display_order, created_at)
  where status = 'published';

insert into public.services (
  title, slug, summary, description, full_description, icon_name, price_mode,
  starting_price, currency, turnaround_time, cta_label, cta_href, status,
  seo_title, seo_description, display_order, pricing, is_active
) values
  ('Flights', 'flights', 'Search supported routes or ask the team to coordinate a flight request.', 'Flight search, booking and managed request support.', 'Search live Duffel test or configured airline offers, review the fare and baggage terms, or submit a managed request when instant booking is unavailable.', 'Plane', 'quote', null, 'USD', 'Offer dependent', 'Search flights', '/flights/search', 'published', 'Flight search and booking support', 'Search flights or request managed booking support with clear fare and baggage terms.', 10, 'Live fare or quote', true),
  ('Hotels', 'hotels', 'Managed accommodation requests matched to your dates, guests, preferences and budget.', 'Hotel quote and reservation coordination.', 'Submit your destination, dates, room needs and preferences. The team records supplier terms and sends a quote for approval before payment.', 'Hotel', 'quote', null, 'USD', 'Usually 1–2 business days', 'Request a hotel', '/hotels', 'published', 'Hotel reservation assistance', 'Request a hotel quote with documented supplier and cancellation terms.', 20, 'Request a quote', true),
  ('Visa Assistance', 'visa-assistance', 'Document checklists and managed visa application support without approval guarantees.', 'Visa documentation and application assistance.', 'Provide your destination, nationality, residence and trip purpose for a tailored document checklist and managed review. Approval always remains with the issuing authority.', 'Stamp', 'quote', null, 'USD', 'Case dependent', 'Start visa assistance', '/visa-assistance', 'published', 'Visa application assistance', 'Visa document checklists and managed application support with no-guarantee disclosure.', 30, 'Request a quote', true),
  ('Travel Insurance', 'travel-insurance', 'Travel-insurance referral and coordination with clear provider disclosure.', 'Travel insurance assistance.', 'Share traveller and trip details to request available coverage from an approved insurer or referral partner. Jay Documentation Hub does not act as the insurer.', 'ShieldCheck', 'quote', null, 'USD', 'Provider dependent', 'Request insurance', '/services/travel-insurance', 'published', 'Travel insurance assistance', 'Request travel-insurance coordination from disclosed third-party providers.', 40, 'Request a quote', true),
  ('Airport Transfers', 'airport-transfers', 'Managed airport pickup and drop-off requests for travellers and luggage.', 'Airport transfer coordination.', 'Provide flight, airport or address, traveller, luggage and vehicle details. A transfer is confirmed only after a supplier accepts the request.', 'Car', 'quote', null, 'USD', 'Usually 1 business day', 'Request a transfer', '/services/airport-transfers', 'published', 'Airport transfer requests', 'Request an airport transfer quote based on route, travellers and luggage.', 50, 'Request a quote', true),
  ('CV, Résumé & Cover Letters', 'cv-resume-cover-letters', 'Professional document preparation with review and revision tracking.', 'CV, résumé and cover-letter writing support.', 'Submit your target role, work history and source documents. The team will confirm scope, timeline, revisions and a quote before work begins.', 'FileText', 'quote', null, 'USD', 'Scope dependent', 'Request document help', '/services/cv-resume-cover-letters', 'published', 'CV and cover-letter services', 'Request professionally managed CV, résumé and cover-letter support.', 60, 'Request a quote', true),
  ('Translations', 'translations', 'Managed document translation requests with language, purpose and deadline review.', 'Document translation coordination.', 'Upload source files securely and specify the language pair, intended use and deadline. Certification or notarisation is quoted only when an eligible provider is available.', 'Languages', 'quote', null, 'USD', 'Scope dependent', 'Request translation', '/services/translations', 'published', 'Document translation services', 'Request document translation with clear language, delivery and certification scope.', 70, 'Request a quote', true),
  ('Documentation Support', 'documentation-support', 'Forms, checklists, file organisation and secure deliverable handling.', 'General documentation support.', 'Request help preparing, reviewing or organising non-legal documents. Scope, required files, revisions and delivery dates are recorded in your account.', 'FileCheck2', 'quote', null, 'USD', 'Scope dependent', 'Request support', '/services/documentation-support', 'published', 'Documentation preparation support', 'Managed document preparation, review and file-organisation services.', 80, 'Request a quote', true),
  ('Consultations', 'consultations', 'Book focused travel or documentation guidance with a recorded topic and follow-up.', 'Travel and documentation consultations.', 'Submit your topic and preferred date. Availability, fee and meeting details are confirmed before the consultation is treated as booked.', 'Users', 'fixed', null, 'USD', 'By appointment', 'Request a consultation', '/consultation', 'published', 'Travel and documentation consultations', 'Request a focused consultation for travel, visa or documentation questions.', 90, 'Fee confirmed at checkout', true),
  ('Residency & Immigration Guidance', 'residency-immigration-guidance', 'Managed information and document support with explicit non-legal-advice boundaries.', 'Residency and immigration document guidance.', 'Request an intake review for residency or immigration documentation. The team will identify whether a regulated lawyer or authorised adviser is required and will not represent general support as legal advice.', 'BriefcaseBusiness', 'quote', null, 'USD', 'Case dependent', 'Request guidance', '/services/residency-immigration-guidance', 'published', 'Residency and immigration document guidance', 'Request managed residency and immigration document support with clear advisory boundaries.', 100, 'Request a quote', true)
on conflict (slug) do update set
  summary = coalesce(nullif(public.services.summary, ''), excluded.summary),
  full_description = coalesce(nullif(public.services.full_description, ''), excluded.full_description),
  icon_name = coalesce(nullif(public.services.icon_name, ''), excluded.icon_name),
  turnaround_time = coalesce(nullif(public.services.turnaround_time, ''), excluded.turnaround_time),
  cta_label = coalesce(nullif(public.services.cta_label, ''), excluded.cta_label),
  cta_href = coalesce(nullif(public.services.cta_href, ''), excluded.cta_href),
  seo_title = coalesce(nullif(public.services.seo_title, ''), excluded.seo_title),
  seo_description = coalesce(nullif(public.services.seo_description, ''), excluded.seo_description),
  display_order = case when public.services.display_order = 0 then excluded.display_order else public.services.display_order end;

drop policy if exists "Public can read active services" on public.services;
create policy "Public can read published services" on public.services
  for select using (status = 'published' and is_active = true);

-- Remove only the exact fixtures previously shipped by supabase/seed.sql.
delete from public.testimonials
where (name, quote) in (
  ('Miriam A.', 'Jay Documentation Hub helped me understand every document I needed before booking my travel.'),
  ('Abdullah K.', 'Clear communication, fast follow-up and excellent travel support.'),
  ('Sarah N.', 'The consultation saved me time and helped me avoid mistakes with my visa preparation.')
);
delete from public.hotel_requests where email = 'demo@example.com' and name = 'Demo Hotel Lead';
delete from public.advisor_leads where email = 'advisor@example.com' and name = 'Demo Advisor Lead';
