# Test Plan

## Static Checks

```bash
npm run typecheck
npm run build
```

## Public Lead Forms

- Submit `/flight-request`; verify Supabase row and confirmation email.
- Submit `/visa-assistance`; verify Supabase row and confirmation email.
- Submit `/contact`; verify Supabase row and confirmation email.
- Submit `/hotels`; verify `hotel_requests`.
- Submit `/travel-advisor`; verify `advisor_leads`.

## Admin Panel

- Login at `/admin/login`.
- Open each `/admin/{resource}` page.
- Create, edit, delete and export CSV.
- Confirm status changes send customer email.
- Confirm search, status filters and pagination work.

## Portal and Vault

- Login at `/portal/login`.
- Upload supported document under 10 MB.
- Attempt unsupported file type and verify rejection.
- Download a document and verify signed URL works.
- Confirm `audit_logs` records upload/download.

## Flights

- Search one-way and round-trip routes.
- Verify demo mode without `DUFFEL_ACCESS_TOKEN`.
- Add Duffel token and verify live offers are stored in `duffel_quotes` and `duffel_offers`.
- Create a test order and verify `duffel_orders`.

## Payments

- Book a consultation and complete Stripe Checkout.
- Use `/api/payments/checkout` for a custom invoice payment.
- Verify Stripe webhook updates `consultations`, `invoices` and `payment_history`.

## Analytics and SEO

- Confirm GA4 and Clarity scripts load only when env vars are present.
- Confirm WhatsApp clicks create analytics events.
- Validate JSON-LD for TravelAgency, FAQ and Blog schemas.
- Run Lighthouse and target 95+ after production env and image caching are configured.
