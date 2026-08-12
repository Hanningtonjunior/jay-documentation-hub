# Exact external blockers

Only credentials, approvals, external services or owner decisions remain here. Do not add locally actionable code tasks.

## Staging execution record — 2026-08-13

Checkpoint `d1b86fc98901ce6ea276883bf62850973da10fde` was created after a clean secret/unrelated-change review. The configured Hub URL and service-role key both identify Supabase project `nseiawwdmvpehmhbbjmf`, but that project cannot be certified as isolated staging from the available configuration: it has no staging marker or expected-project pin, and a read-only Auth count found six users whose addresses were not clearly synthetic (no addresses were printed). No migration or data mutation was attempted.

The fail-closed command `npm run validate:hub-staging -- --env=.env.staging` requires these exact Hub operator values before any database action:

| Variable | Service | Obtain from | Enter in |
| --- | --- | --- | --- |
| `DEPLOYMENT_ENV` | Jay Documentation Hub | Set by the operator to the literal `staging` only after confirming the target environment | Local secure `.env.staging` and the isolated staging deployment environment |
| `EXPECTED_HUB_SUPABASE_PROJECT_REF` | Hub Supabase staging | Supabase Dashboard → the isolated staging project → Project Settings / project ref | Local secure `.env.staging` and staging deployment environment; it must match the URL, database connection and JWT key claims |
| `HUB_STAGING_DATABASE_URL` | Hub Supabase staging | Supabase Dashboard → Connect → direct or session-pooler connection string for the same staging project | Local secure migration-operator `.env.staging` only; do not expose it to browser code or commit it |
| `NEXT_PUBLIC_SITE_URL` | Hub staging deployment | The assigned HTTPS staging hostname in the deployment platform | Hub staging deployment environment and local `.env.staging` |
| `TRUSTED_ORIGINS` | Hub staging deployment | The exact `NEXT_PUBLIC_SITE_URL` origin | Hub staging deployment environment and local `.env.staging`; no wildcard or production hostname |

Current validator output also confirms `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and `DUFFEL_ACCESS_TOKEN` are test-mode classes. A live Duffel search returned `liveMode: false`. A read-only Stripe test API call found zero active recurring prices.

## Controlled staging acceptance

The configured hosted Hub project has not received `20260812_01_service_cms.sql` or `20260812_02_premium_managed_services.sql`. The 2026-08-13 read-only probe returned `42703` for `services.status` and `documents.malware_scan_status`, and `PGRST205` for `plans`, `subscriptions`, and `service_requests`; the legacy `services` table has zero rows. After the staging validator passes, take/verify a backup and apply the two files in that order using `HUB_STAGING_DATABASE_URL`, then verify schema, constraints, RLS, functions, triggers and the ten seeded service slugs.

Missing from the current local Hub environment (all are required by the validator):

- `JAY_MAIL_API_URL`
- `JAY_MAIL_API_KEY`
- `JAY_MAIL_TEMPLATE_CONSULTATION_REQUESTED`
- `JAY_MAIL_TEMPLATE_FLIGHT_REQUESTED`
- `JAY_MAIL_TEMPLATE_VISA_REQUESTED`
- `JAY_MAIL_TEMPLATE_HOTEL_REQUESTED`
- `JAY_MAIL_TEMPLATE_TRAVEL_ADVISOR_REQUESTED`
- `JAY_MAIL_TEMPLATE_DOCUMENT_UPLOADED`
- `JAY_MAIL_TEMPLATE_FLIGHT_BOOKED`
- `JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED`
- `JAY_MAIL_TEMPLATE_VISA_APPLICATION_CREATED`
- `JAY_MAIL_TEMPLATE_CONTACT_REQUESTED`
- `JAY_MAIL_TEMPLATE_STATUS_UPDATED`
- `JAY_MAIL_TEMPLATE_INVOICE_CREATED`
- `JAY_MAIL_TEMPLATE_SERVICE_REQUESTED`

Obtain `JAY_MAIL_API_URL` from the Jay Mail staging deployment, create `JAY_MAIL_API_KEY` as a staging API key scoped to `mail.send`, and copy each numeric template ID from the Jay Mail staging template list. Enter all values in the **Hub staging** secret/configuration store and the secure Hub `.env.staging`; never enter them in browser-visible variables.

The separate **Jay Mail staging service** is also missing:

- `DATABASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Obtain all four from Supabase project `hzowvbtgzukqlmazvtlm` (Dashboard → Connect and API settings) and enter them in the **Jay Mail staging service** environment, not in the Hub database configuration. The validator rejects retired project `kvcbvwlchhggmlkfqkhz` and mismatched URLs/connections.

The current Hub environment does not contain a Jay Mail staging environment file or repository, so `npm run validate:jay-mail-staging -- --hub-env=.env.staging --jay-mail-env=/secure/path/to/jay-mail/.env.staging` cannot pass yet.

After these values exist in isolated staging, run:

```bash
npm run validate:hub-staging -- --env=.env.staging
npm run validate:jay-mail-staging -- --hub-env=.env.staging --jay-mail-env=/secure/path/to/jay-mail/.env.staging
npm run test:duffel-search
npm run test:e2e-flight
```

Execute exactly one clearly labelled test customer/payment/order. Use Stripe test mode and Duffel test mode only. Replay the captured signed Stripe event and retry the relevant Jay Mail event; then query by checkout attempt, Stripe session, Duffel order, invoice number and Jay Mail idempotency key to prove there is one of each.

## Document scanning

`DOCUMENT_MALWARE_SCANNER` is missing for the Hub staging service. Its value must be the owner-approved scanner/provider identifier; enter it in the Hub staging secret/configuration store and secure `.env.staging`. The repository deliberately does not accept a scanner name as proof of scanning and has no provider-specific adapter or credential contract yet. Select an approved malware scanning provider or isolated scanner first; obtain its endpoint/credentials from that provider and enter them only in the Hub staging secret store after the adapter contract is implemented. The scanner must read quarantined private objects and set `documents.malware_scan_status` to `clean`, `rejected` or `failed` based on a real scan. Never use the admin UI or SQL to mark an unscanned file clean. Until this exists, files remain non-downloadable and the controlled transaction/document acceptance gate is blocked.

## Premium billing

The Stripe test account currently has zero active recurring prices. The owner must supply a currency and monthly/yearly amount for each sellable row `premium_customer`, `managed_domain`, and `byo_domain`, or provide existing Stripe test `price_…` IDs. Create matching recurring test prices in Stripe Dashboard → test mode → Product catalog. After the migration, enter their IDs in `plans.stripe_price_monthly_id` and `plans.stripe_price_yearly_id` for the matching plan rows and set `plans.price_monthly`, `plans.price_yearly`, and `plans.currency` to the same commercial values. These are database mappings, not environment variables. Do not create arbitrary prices or sell/grant a paid plan before owner approval.

## Jay Mail product handoff

The Jay Mail repository is not inside this authorized workspace. That team must implement or verify persistent contacts/import/export/tags/consent/suppression; campaigns, schedule/cancel and analytics; signed provider events and unknown-event quarantine; domains/SPF/DKIM/DMARC; managed-domain registrar transactions; BYO verification and limits; queue/backoff/dead letter/provider fallback; template asset fallbacks and plain text; scoped hashed API keys; complaints/bounces/unsubscribe/abuse controls. Real registrar, email-provider and DNS credentials/approvals are required.

## Deployment decisions and accounts

- The repository has no `.vercel/project.json`, installed Vercel CLI, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, or `VERCEL_PROJECT_ID`, and no isolated staging hostname is configured. If Vercel remains the deployment provider, obtain `VERCEL_TOKEN` from Vercel Account Settings → Tokens and `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` from the isolated staging project settings (or its downloaded project metadata); enter them only in the secure deployment operator environment and link only that staging project. Deployment remains blocked until the Hub staging validator passes.
- Legal entity name/address, governing law, consumer cancellation rights, privacy controller/contact, retention periods and approved policy wording require owner/counsel decision.
- Configure DNS/HTTPS and redirects for `jaydocumentationhub.com`, a separate staging hostname, and exact trusted origins.
- Provision distributed rate limiting, error monitoring, uptime checks and scheduled Supabase backup/restore drills.
- Approve supplier/insurer/transfer/eSIM accounts before enabling an instant adapter. Managed requests remain the honest fallback.
