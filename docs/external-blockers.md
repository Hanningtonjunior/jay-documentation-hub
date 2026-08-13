# Exact external blockers

Only credentials, approvals, external services or owner decisions remain here. Do not add locally actionable code tasks.

## Continuation record — 2026-08-13

Fresh execution evidence: the authenticated Vercel connector reconfirmed team `Jaydocumentationhub`, project `jay-documentation-hub-staging`, project ID `prj_vOG5u5VTIzFM4Ut5dt7LPnEdP0nD`, and `live:false`. The authorized source manifest was exactly 301 regular files / 6,098,862 bytes with aggregate manifest SHA-256 `187898cef754a3b65b501c51ba56606c34f5da9e414e5e4b10ece69d3982fb34`. It contained no forbidden paths: `.git`, `node_modules`, `.next`, `.vercel`, non-template environment files, caches, logs, screenshots, database exports and unrelated artifacts were excluded. `.env.example` was included as a placeholder-only template. Credential scanning found no real secret; three database-URL matches were synthetic test fixtures with placeholder hosts and credentials.

The single fully specified production-target upload to this isolated staging project was rejected before execution because the connector approval reviewer exhausted its context window. Vercel lists zero newer deployments. The stable alias therefore still points to ready deployment `dpl_EP4qvyAHEgxycaFnxWQzsZR8qZn9` from commit `812ad49b28188b2be7f3826112a7d25758a175ab`, and `/api/health/staging-preflight` remains `404` on that old source. No production system was contacted and no Vercel deployment was created.

Independent verification completed successfully: TypeScript, ESLint, all automated/security tests, functionality audit (34 pages / 36 APIs / 198 source files), optimized production build (44 static pages), local production health/smoke and the 20-page Playwright audit passed. The local staging preflight correctly returned `503 blocked`; `DOCUMENT_MALWARE_SCANNER` remains non-operational by design. The approved empty-payload rejection probes returned Jay Mail `401` for a fabricated invalid key, Stripe `400` for an invalid signature, and Hub `403` for an unauthorized origin. The Stripe and origin probes also returned the same rejection codes on the unchanged stable staging alias. Each rejection occurred before payload processing, provider calls or business-data writes, so the probes created no email, payment, Stripe object, Duffel order, booking, invoice, user or other business record. No acceptance transaction, migration, real email, valid transactional payload or malware-status mutation was attempted.

Jay Mail staging health remained HTTP `200`, but Vercel runtime logs also showed unrelated scheduled `GET /api/mail/process` requests failing with HTTP `500` because the processor's `email_queue` query could not run. This was not caused by the invalid-key probe, but it is an operational blocker for real mail processing and must be resolved in the separate Jay Mail staging service before acceptance.

A fresh npm advisory request could not reach the registry from the sandbox; its approved network retry was rejected before execution by the same approval-review context failure. `package-lock.json` remained unchanged with SHA-256 `3fef148d782ced0fb357343b67fd143c144aaaa9717f4169869c3e0d2b392d4c`. The preceding full and production-only audits remain the latest completed evidence at zero vulnerabilities; a fresh advisory response is still pending.

The revoked-key probe was intentionally not run because no secure revoked test key exists. It is pending evidence only and does not block deployment verification. `DOCUMENT_MALWARE_SCANNER` remains an accepted external blocker: deployment and rejection testing may proceed, but the final acceptance transaction remains blocked.

The authenticated Vercel connector positively identified team `Jaydocumentationhub` and the isolated project `jay-documentation-hub-staging` (`live:false`). Its stable alias is `https://jay-documentation-hub-staging.vercel.app`. The alias still points to ready deployment `dpl_EP4qvyAHEgxycaFnxWQzsZR8qZn9`, built from commit `812ad49b28188b2be7f3826112a7d25758a175ab`; no newer deployment was created during this continuation.

The current alias health endpoint returned `200`, with environment, database, Stripe, Duffel and Jay Mail checks true. That deployed commit checks only the original 12 template variables for nonempty values; it cannot prove template ID ordering or `JAY_MAIL_TEMPLATE_SERVICE_REQUESTED`. The Jay Mail staging health endpoint independently returned `200`, `status=ready`, `liveness=ok`, and `readiness.database=ready` at the exact URL `https://jay-mail-staging.vercel.app`.

The repository now encodes and tests the exact template mapping IDs 1–13 and adds a secret-safe `/api/health/staging-preflight` route. The attempted upload manifest contained 301 files / 6,094,398 bytes. The 4,529-byte increase from the disclosed manifest was limited to requested evidence appended to these handoff documents; no file was added. `.git`, `node_modules`, `.next`, `.vercel`, `.env.local`, logs, screenshots, dumps and test artifacts were outside the manifest. That exact attempted manifest passed credential-pattern scanning with zero hits; `.env.example` was the only environment-named file and contained placeholders only.

After a second explicit post-failure approval, the exact 301-file / 6,095,868-byte manifest again passed identity, exclusion, byte-count and credential checks. The authenticated Vercel deployment call was nevertheless rejected before execution with: `Automatic approval review failed: Error running remote compact task: Codex ran out of room in the model's context window.` Per operator instruction, it was not retried or routed through another mechanism. The same pre-execution reviewer failure rejected the approved local production-server launch, deployed Playwright audit, read-only npm advisory request and empty-payload rejection probes. No new deployment, browser/server process or external POST was created. The smallest continuation is a fresh Codex task/context carrying the same restricted approval; any later deployment must still target `production` **inside `jay-documentation-hub-staging` only**.

Read-only evidence after the failed attempt: stable Hub health is HTTP `200`; Jay Mail health is HTTP `200/ready`; `/api/health/staging-preflight` is HTTP `404` because the new source is not deployed; the stable alias remains on `dpl_EP4qvyAHEgxycaFnxWQzsZR8qZn9`; and Vercel lists zero newer deployments. Local TypeScript, ESLint, automated/security tests, functionality audit and optimized production build all pass, with zero real provider calls.

The scanner gate is still a functional blocker, not merely a missing string: this repository has quarantine enforcement but no supported scanner adapter or authenticated result-ingestion contract. `DOCUMENT_MALWARE_SCANNER` alone cannot establish operational scanning. The preflight therefore fails closed with `supported_scanner_adapter_not_implemented`, and the acceptance transaction must not run.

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

The Jay Mail operator reports that staging provisioning is complete against Supabase project `hzowvbtgzukqlmazvtlm`: its stable API health is `200/ready`, the scoped key is active with only `mail.send`, and templates 1–13 are active. The Hub repository does not contain the Jay Mail service repository or its secret environment, so the service-side database-ref/key-scope/template records cannot be independently enumerated here. Never copy the four Jay Mail database variables into the Hub database configuration. The validator continues to reject retired project `kvcbvwlchhggmlkfqkhz` and mismatched URLs/connections.

The revoked-key probe additionally requires an authenticated Jay Mail staging operator session in the Jay Mail admin/key-management workflow. There is no operator credential, admin connector or Jay Mail repository in this workspace, so no test key could be issued or revoked. Do not invent an environment-variable name or reuse `JAY_MAIL_API_KEY`; the operator should create and revoke a test-only key in Jay Mail staging, expose it only to the secure test runner for the one rejection request, then delete it from that runner.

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

- The ignored local `.vercel/project.json` and authenticated connector both identify `jay-documentation-hub-staging` (`prj_vOG5u5VTIzFM4Ut5dt7LPnEdP0nD`) in team `Jaydocumentationhub`; Vercel reports `live:false`. No Vercel token is stored or required in the upload manifest. Deployment is blocked only by the automatic approval review failure described above; after a fresh approval, link and deploy only this exact staging project.
- Legal entity name/address, governing law, consumer cancellation rights, privacy controller/contact, retention periods and approved policy wording require owner/counsel decision.
- Configure DNS/HTTPS and redirects for `jaydocumentationhub.com`, a separate staging hostname, and exact trusted origins.
- Provision distributed rate limiting, error monitoring, uptime checks and scheduled Supabase backup/restore drills.
- Approve supplier/insurer/transfer/eSIM accounts before enabling an instant adapter. Managed requests remain the honest fallback.
