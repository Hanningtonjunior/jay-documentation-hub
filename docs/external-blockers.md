# Exact external blockers

Only credentials, approvals, external services or owner decisions remain here. Do not add locally actionable code tasks.

## Controlled staging acceptance

The configured hosted Hub project has not received `20260812_01_service_cms.sql` or `20260812_02_premium_managed_services.sql`: a read-only schema probe returned PostgreSQL `42703` for new columns and PostgREST `PGRST205` for new tables. The project is not labelled as staging in local configuration, so the migrations were intentionally not applied without explicit environment authorization. Apply them to an isolated staging project before browser/provider acceptance.

Missing from the current local Hub environment:

- `JAY_MAIL_API_URL`
- `JAY_MAIL_API_KEY`
- `JAY_MAIL_TEMPLATE_FLIGHT_BOOKED`
- `JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED`
- `JAY_MAIL_TEMPLATE_INVOICE_CREATED`
- `JAY_MAIL_TEMPLATE_SERVICE_REQUESTED` and the remaining event template IDs in `.env.example`

The current Hub `NEXT_PUBLIC_SUPABASE_URL` is not the Jay Mail service project and must not be changed merely to match Jay Mail: the Hub and Jay Mail are separate services. In the **Jay Mail staging service**, configure `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from project `hzowvbtgzukqlmazvtlm`. The validator rejects retired project `kvcbvwlchhggmlkfqkhz`.

After these values exist in isolated staging, run:

```bash
npm run validate:jay-mail-staging -- --hub-env=.env.staging --jay-mail-env=/secure/path/to/jay-mail/.env.staging
npm run test:duffel-search
npm run test:e2e-flight
```

Execute exactly one clearly labelled test customer/payment/order. Use Stripe test mode and Duffel test mode only. Replay the captured signed Stripe event and retry the relevant Jay Mail event; then query by checkout attempt, Stripe session, Duffel order, invoice number and Jay Mail idempotency key to prove there is one of each.

## Document scanning

Select and configure a malware scanning provider or isolated scanner. It must read quarantined private storage objects and set `documents.malware_scan_status` to `clean`, `rejected` or `failed` without exposing the file publicly. Until this exists, uploaded files correctly remain non-downloadable and production document intake is blocked.

## Premium billing

The owner must choose plan currencies/prices and create matching recurring Stripe products/prices in test mode first, then populate `plans.stripe_price_monthly_id` and/or `plans.stripe_price_yearly_id`. No paid plan can be sold or granted before that configuration.

## Jay Mail product handoff

The Jay Mail repository is not inside this authorized workspace. That team must implement or verify persistent contacts/import/export/tags/consent/suppression; campaigns, schedule/cancel and analytics; signed provider events and unknown-event quarantine; domains/SPF/DKIM/DMARC; managed-domain registrar transactions; BYO verification and limits; queue/backoff/dead letter/provider fallback; template asset fallbacks and plain text; scoped hashed API keys; complaints/bounces/unsubscribe/abuse controls. Real registrar, email-provider and DNS credentials/approvals are required.

## Deployment decisions and accounts

- Legal entity name/address, governing law, consumer cancellation rights, privacy controller/contact, retention periods and approved policy wording require owner/counsel decision.
- Configure DNS/HTTPS and redirects for `jaydocumentationhub.com`, a separate staging hostname, and exact trusted origins.
- Provision distributed rate limiting, error monitoring, uptime checks and scheduled Supabase backup/restore drills.
- Approve supplier/insurer/transfer/eSIM accounts before enabling an instant adapter. Managed requests remain the honest fallback.
