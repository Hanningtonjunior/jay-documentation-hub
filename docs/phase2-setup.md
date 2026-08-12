# Phase 2 Platform Setup

Run the Phase 2 migration after the original schema:

```sql
-- Supabase SQL Editor
-- 1. supabase/schema.sql
-- 2. supabase/migrations/20260621_phase2_platform.sql
-- 3. supabase/migrations/20260621_production_hardening.sql
-- 4. supabase/seed.sql
```

## Admin Panel

The admin panel supports CRUD, search, filters, pagination and CSV export for:

- Services
- Flight Requests
- Visa Requests
- Consultations
- Contact Messages
- Blog Posts
- Testimonials
- FAQ Items
- Hotel Requests
- Advisor Leads

Create admin users in Supabase Auth, then create a matching row in `profiles` with role `admin` or `owner`.

## Client Portal

`/portal/login` uses Supabase Auth. Authenticated users can view request statuses, invoices and their document vault.

To associate public form submissions with users, set `user_id` on the matching lead rows when the admin verifies the client account.

## Document Vault

The migration creates a private Supabase Storage bucket:

```text
document-vault
```

Supported file types:

- PDF
- JPEG
- PNG
- WebP

Default max upload size is 10 MB. Uploads are signature-checked and quarantined until an external malware scanner marks them `clean`. Clean downloads use 60-second signed URLs and all uploads/downloads are written to `audit_logs`.

## Duffel

Set:

```bash
DUFFEL_ACCESS_TOKEN=
```

Without a token, `/flights/search` returns an honest configuration error and offers a managed flight request. With a test-mode token, the server calls Duffel Offers and Orders APIs and stores quotes/offers/orders in Supabase. Production-facing demo offers are never generated.

## Analytics

Set these public variables:

```bash
NEXT_PUBLIC_GA_MEASUREMENT_ID=
NEXT_PUBLIC_GSC_VERIFICATION=
NEXT_PUBLIC_CLARITY_PROJECT_ID=
```

Tracked events include form submissions, consultation checkout starts, flight searches, selected offers and WhatsApp clicks.
