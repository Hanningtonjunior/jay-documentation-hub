# Supabase Setup Guide

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Run `supabase/seed.sql` to add sample services, testimonials, FAQ items and blog posts.
4. Run `supabase/migrations/20260621_phase2_platform.sql` for CRM, portal, document vault, Duffel, hotel, advisor, invoice and payment tables.
5. Run `supabase/migrations/20260621_production_hardening.sql` for admin RBAC policies, storage policies and RLS verification.
6. In Authentication, enable email/password sign-in.
7. Create an admin user from Supabase Auth.
8. Copy these values into `.env.local` and Vercel:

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
