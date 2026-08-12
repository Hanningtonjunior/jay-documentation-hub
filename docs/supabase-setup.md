# Supabase Setup Guide

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql` only for a brand-new project.
3. Apply migrations in filename/date order: Phase 2, production hardening, trip assistance, flight booking production, service CMS, then premium/managed services.
4. For local/staging bootstrap only, run `supabase/seed.sql`. It contains launch catalogue and FAQ/blog starter content; review all content before production. It no longer creates demo leads or fabricated testimonials.
5. In Authentication, enable email/password sign-in, email verification and the correct site/redirect URLs.
6. Create an owner/admin user from Supabase Auth and create the matching `profiles` row with least privilege.
7. Copy these values into the appropriate local or deployment secret store:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

The service role key is used only in server routes. Never expose it in client code.

## CRM Workflow

Lead tables include:

- `status`: New, Contacted, Qualified, Converted
- `tags`: text array for lead categorization
- `internal_notes`: private team notes

Admin CRUD screens can be expanded from the table-backed dashboard cards in `/admin`.

Phase 2 adds:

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

Later migrations add production flight payment/order idempotency, traveller and visa/insurance cases, complete service publication, premium plans/subscriptions/usage, managed service cases, cancellation/refund review, communication preferences and account deletion requests. See `docs/completion-matrix.md` for the current surface.
