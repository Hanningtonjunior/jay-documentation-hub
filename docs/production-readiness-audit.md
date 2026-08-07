# Production Readiness Audit

Date: 2026-06-21

## Dependency Security

- Upgraded Next.js from `15.0.4` to `15.5.19`, the latest 15.x release returned by npm.
- Added a PostCSS override to force nested dependencies to the top-level patched version.
- Final `npm audit --json` result: 0 vulnerabilities.

## API Authorization Review

Public lead capture routes:

- `/api/flight-request`
- `/api/visa-request`
- `/api/contact`
- `/api/consultation`
- `/api/hotels`
- `/api/travel-advisor`

Controls: Zod validation, same-origin checks, rate limiting, server-side Supabase service insert and transactional email.

Protected routes:

- `/api/admin/[resource]`
- `/api/admin/[resource]/[id]`
- `/api/payments/checkout`
- `/api/portal/documents`
- `/api/portal/documents/[id]/download`
- `/api/flights/orders`

Controls: authenticated user/admin checks, same-origin checks on mutating routes, rate limiting where relevant, audit logging for sensitive document actions.

Integration routes:

- `/api/flights/offers` is public but rate-limited and same-origin checked.
- `/api/stripe/webhook` verifies Stripe signatures and performs idempotent reconciliation.

## Supabase RLS Review

The production hardening migration enables RLS on all application tables:

- `profiles`
- `services`
- `flight_requests`
- `visa_requests`
- `consultations`
- `contact_messages`
- `blog_posts`
- `testimonials`
- `faq_items`
- `crm_tasks`
- `audit_logs`
- `documents`
- `hotel_requests`
- `hotel_recommendations`
- `advisor_leads`
- `duffel_quotes`
- `duffel_offers`
- `duffel_orders`
- `invoices`
- `payment_history`

Admin policies now rely on `public.is_admin()`, which permits only `profiles.role in ('admin', 'owner')`.

## Document Vault Security

- Bucket: `document-vault`
- Bucket visibility: private
- Upload path format: `{user_id}/{timestamp}-{safe_filename}`
- MIME types: PDF, JPEG, PNG, WebP
- Default file limit: 10 MB
- Download URLs: signed URLs with 60-second expiration
- Ownership enforcement: API queries require `documents.user_id = auth.uid()`
- Audit events: upload and download

## Stripe Reconciliation

- Webhook verifies `STRIPE_WEBHOOK_SECRET`.
- Consultation payments update `consultations.payment_status`.
- Invoice payments update `invoices.status`.
- Payment history insertion is idempotent by `provider_reference`.
- Invoice payment history preserves `user_id` ownership.

## Remaining Risks

- Legal pages are templates and should receive jurisdiction-specific legal review.
- Rate limiting is in-memory; use Redis/Vercel KV for multi-instance production.
- Supabase migrations should be applied and verified in staging before production.
- Duffel live order flow requires credentialed end-to-end testing.
- Portal request visibility requires operational assignment of `user_id` on relevant lead records.
