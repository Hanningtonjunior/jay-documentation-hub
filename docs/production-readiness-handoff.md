# Production readiness handoff

Date: 2026-08-13

## Continuation evidence

### Fresh execution result

- Vercel identity reconfirmed: team `Jaydocumentationhub`; project `jay-documentation-hub-staging`; ID `prj_vOG5u5VTIzFM4Ut5dt7LPnEdP0nD`; project flag `live:false`; requested target `production` only inside that isolated staging project.
- Exact authorized manifest: 301 regular files / 6,098,862 bytes; aggregate manifest SHA-256 `187898cef754a3b65b501c51ba56606c34f5da9e414e5e4b10ece69d3982fb34`. Forbidden-path count was zero. `.git`, `node_modules`, `.next`, `.vercel`, non-template environment files, caches, logs, screenshots, database exports and unrelated artifacts were absent. `.env.example` contained placeholders only. The only credential-pattern matches were three synthetic database-URL fixtures with placeholder hosts and credentials; no real secret was found.
- Deployment did not execute. After the file manifest was rechecked immediately before packaging, the single fully specified connector request was rejected by its approval reviewer because that reviewer exhausted its context window. Vercel reports zero newer deployments. The stable alias remains on `dpl_EP4qvyAHEgxycaFnxWQzsZR8qZn9` / commit `812ad49b28188b2be7f3826112a7d25758a175ab`; the new staging preflight is consequently `404` there. No alternate deployment mechanism was used.
- Local verification passed: `npm run typecheck`, `npm run lint`, `npm test` with zero provider calls, `npm run audit:functionality` (34 pages / 36 APIs / 198 source files), `npm run build` (44 static pages), local production health/smoke, and `npm run audit:browser` (20 public pages, auth redirects, desktop actions and mobile navigation). Browser evidence showed HTTP 200, meaningful content, 57 interactive elements, no framework overlay and no page exception. The local production server was stopped and port 3107 released after verification.
- Local health correctly returned `503 degraded` for the non-staging local environment; local `/api/health/staging-preflight` correctly returned `503 blocked`. This is fail-closed evidence, not a claim that malware scanning works.
- Approved empty-payload rejection probes passed: fabricated invalid Jay Mail key → `401 Invalid API key format`; fabricated Stripe signature → `400 Webhook signature verification failed`; unauthorized origin → `403 Invalid request origin`. The Stripe and origin probes produced the same rejections on the unchanged stable staging alias. The Stripe handler rejected before event construction/database claim, the Hub route rejected before body parsing/insertion, and Jay Mail rejected before accepting a key or payload. Therefore the probes created no email, payment, Stripe object, Duffel order, booking, invoice, user or other business record.
- Jay Mail staging health remained HTTP `200`, but its Vercel runtime logs showed unrelated scheduled `GET /api/mail/process` requests returning HTTP `500` because an `email_queue` query failed. This is separate-service operational evidence, not an effect of the invalid-key probe, and must be resolved before real mail acceptance.
- No acceptance transaction, real email, migration, valid transactional probe, Stripe webhook replay, Duffel order, user creation or `malware_scan_status` mutation was performed. The revoked-key probe was intentionally omitted for lack of a secure revoked test key and remains pending rather than deployment-blocking.
- A fresh full npm audit was attempted without dependency changes. The sandbox could not reach the advisory endpoint, and the approved network retry was rejected before execution by the same approval-review context failure. `package-lock.json` stayed unchanged at SHA-256 `3fef148d782ced0fb357343b67fd143c144aaaa9717f4169869c3e0d2b392d4c`; the preceding zero-vulnerability full and production-only audits remain the latest completed advisory evidence.
- `DOCUMENT_MALWARE_SCANNER` remains an accepted external blocker. Deployment and rejection testing may proceed, but the final acceptance transaction remains blocked because no supported scanner adapter/result-ingestion contract exists.

- Vercel connector target: team `Jaydocumentationhub`, project `jay-documentation-hub-staging`, project flag `live:false`.
- Stable alias: `https://jay-documentation-hub-staging.vercel.app`; currently resolves to ready deployment `dpl_EP4qvyAHEgxycaFnxWQzsZR8qZn9` from commit `812ad49b28188b2be7f3826112a7d25758a175ab`.
- Stable Hub health: `200`, with environment/database/Stripe/Duffel/Jay Mail true. Its old source validates only 12 nonempty template variables, so it is not evidence for the new 13th mapping.
- Stable Jay Mail health at the exact required URL: `200`, `status=ready`, `liveness=ok`, database `ready`. No email was sent.
- Local contract added: consultation=1, flight request=2, visa request=3, hotel=4, travel advisor=5, document uploaded=6, payment received=7, flight booked=8, visa application=9, contact=10, status update=11, invoice=12, managed service request=13.
- Local scanner negatives now explicitly cover pending, infected, failed and timed-out states; every non-clean state returns a locked/quarantined decision.
- Local verification after these changes: TypeScript pass, ESLint pass, automated tests pass, optimized build pass with 44 static pages and the new staging-preflight API, functionality audit pass for 34 pages / 36 APIs / 198 source files, secret scan zero hits, diff whitespace check clean.
- Deployment did not occur. The exact attempted 301-file / 6,094,398-byte source manifest passed exclusions and credential scanning, but the automatic approval review service exhausted its own context window and rejected the authenticated Vercel call before execution. Vercel confirms zero newer deployments and the stable alias remains on `dpl_EP4qvyAHEgxycaFnxWQzsZR8qZn9`. A fresh explicit approval issued after this failure is required before retrying; another mechanism must not be used as a workaround.
- The same pre-execution review failure blocked the approved local production-server launch, deployed Playwright audit, npm advisory network retry and three empty-payload rejection probes. Therefore no local server, browser session or external POST was created in this continuation. The dependency lockfile remains unchanged from the preceding zero-vulnerability audit; the attempted fresh audit has no result because the sandbox request could not reach npm and the required elevated retry was blocked.
- Independent local gates were rerun after the failures: TypeScript pass, ESLint pass, all automated tests pass with zero provider calls, optimized production build pass with 44 static pages, and functionality audit pass for 34 pages / 36 APIs / 198 source files.

### Post-reapproval attempt

- The user issued a second explicit approval after the reviewer failures. Vercel project identity was reconfirmed as `jay-documentation-hub-staging` / `prj_vOG5u5VTIzFM4Ut5dt7LPnEdP0nD`, `live:false`; local Stripe and Duffel credentials classified as test mode.
- The exact 301-file / 6,095,868-byte manifest passed exclusion and credential scans with zero hits and no live credential pattern. Its single production-target upload attempt inside the staging project was rejected before execution with `Automatic approval review failed: Error running remote compact task: Codex ran out of room in the model's context window.` It was not retried.
- The same reviewer response rejected, before execution, the local production-server launch, deployed Playwright audit, read-only npm audit request, and empty-payload fabricated-key/invalid-signature/unauthorized-origin probes. No external POST or local browser/server process was created.
- Read-only connector evidence: Hub health HTTP `200`; Jay Mail health HTTP `200/ready`; staging preflight HTTP `404` on the old deployment; stable alias still on `dpl_EP4qvyAHEgxycaFnxWQzsZR8qZn9`; zero new deployments.
- Local gates rerun after the second failure: TypeScript pass, ESLint pass, all tests pass with zero provider calls, functionality audit pass for 34 pages / 36 APIs / 198 source files, and optimized build pass with 44 static pages.
- A revoked Jay Mail key could not be created because no authenticated Jay Mail operator workflow, admin connector or service repository is available in this workspace. No key material was created, stored or printed.
- The smallest required manual action is to start a fresh Codex task/context with the same tightly scoped approval and continue from this workspace. Do not retry these actions again in this task.

The controlled transaction remains prohibited. Even after deployment, the scanner preflight will fail because no supported scanner adapter/result-ingestion contract exists. Migrations and recurring Stripe price mappings must also be proved by the deployed preflight before transaction authorization.

Checkpoint `d1b86fc98901ce6ea276883bf62850973da10fde` contains the launch-critical implementation. Subsequent staging-hardening changes require all Jay Mail template IDs, add a fail-closed Hub staging validator, and protect API namespaces at middleware level.

The configured Hub project is `nseiawwdmvpehmhbbjmf`, but it was not mutated because available evidence does not prove it is isolated staging. The service-role JWT matches the URL project ref, but no environment/project pin or migration database URL exists and the project has six Auth users whose addresses were not clearly synthetic. Read-only probes confirm both checked-in migrations are absent: `42703` for the new service/document columns and `PGRST205` for `plans`, `subscriptions`, and `service_requests`; the legacy service table is empty.

Provider evidence: both Stripe keys classify as test mode; a Stripe test API read found zero active recurring prices; Duffel returned a real offer with `liveMode:false`. No payment, airline order, email, deployment, migration, webhook replay, or scanner-status mutation was performed.

## 2026-08-13 verification evidence

- `npm run typecheck` — pass.
- `npm run lint` — pass.
- `npm test` — pass: 9 origin cases, Jay Mail provider/idempotency cases with zero real calls, production schema/security contracts including protected API auth and the staging guard.
- `npm run audit:functionality` — pass: 34 pages, 35 API routes, 197 source files.
- `npm run build` — pass: optimized Next.js production build and 44 generated static pages.
- `npm start -- -p 3107` plus `npm run audit:browser` — pass: 20 public pages, auth redirects, desktop actions and mobile navigation.
- Negative production-smoke requests — unauthenticated account/documents/download/admin/billing returned `401`; invalid Stripe signature returned `400`. Health returned expected `503` because Jay Mail and document scanning are not configured.
- `npm audit --omit=dev --audit-level=high` and full `npm audit --audit-level=high` — zero vulnerabilities across 880 resolved dependencies.
- `npm run test:duffel-search` — pass in test mode; no order created.
- `npm run validate:hub-staging -- --env=.env.local` — correctly blocked on exact staging identity/connection/origin values while reporting Stripe and Duffel test mode.
- `npm run validate:jay-mail-staging -- --hub-env=.env.local` — correctly blocked and listed all Hub template/API variables plus the four Jay Mail service values.

## Implemented by system

- Security: repaired exact origin handling for canonical, proxy and preview deployments; preserved fail-closed mutation behavior; added suspension checks and scoped operator policies.
- CMS: completed service fields/publication workflow and seeded ten launch services idempotently; removed exact fake testimonial/demo lead fixtures.
- Commerce: retained payment-before-Duffel ordering, added selected real ancillary pricing/order support, cancellation/refund capture, invoice numbering, reconciliation and expanded webhook lifecycles.
- Premium: added real plans, subscriptions, status history, grace/cancel fields, Stripe Checkout/customer portal, server entitlement resolution, traveller/storage limits, admin plan configuration and customer billing/usage.
- Managed service operations: added persisted intake/quote/assignment/supplier/payment/deliverable states, customer tracking and admin queues for non-instant services.
- Customer/staff: added customer registration/reset, profile/preferences, data export, deletion requests, notifications/billing/service tracking, and scoped staff/agent queues.
- Files: added content-signature checks, private quarantine, retention review fields and clean-only signed downloads.
- Jay Mail: added correct staging project validation, retired-project rejection, template event coverage and an exact separate-service handoff.
- Content/operations: added consent-gated analytics, expanded legal-review drafts, completion matrix, external blockers and launch evidence.

## Safe deployment order

1. Populate the exact staging variables in `docs/external-blockers.md`; run `npm run validate:hub-staging -- --env=.env.staging` and require `ready:true`.
2. Create an isolated backup/snapshot and verify rollback access.
3. Using only `HUB_STAGING_DATABASE_URL`, apply existing migrations in chronological order, then `20260812_01_service_cms.sql` and `20260812_02_premium_managed_services.sql` to staging.
4. Verify constraints, RLS policies, functions, triggers and the idempotent ten-service catalog; do not run production seed fixtures.
5. Configure staging environment values from `.env.example`, using test-mode Stripe/Duffel and exact staging origins.
6. Configure the separate Jay Mail staging project `hzowvbtgzukqlmazvtlm` and pass `npm run validate:jay-mail-staging` with every template ID.
7. Obtain owner prices/currency, create recurring Stripe test prices, and map them to the matching plan rows.
8. Implement/configure the approved document scanner and verify real pending, clean, rejected and failed paths. Never mark an unscanned file clean.
9. Redeploy staging, rerun all local/negative/security gates, then execute exactly one labelled test customer/payment/Duffel order.
10. Replay the captured signed Stripe webhook and retry the same Jay Mail event; prove one payment, order, booking, invoice and email/idempotency record by durable provider keys.
11. Obtain owner/counsel approval for legal content, pricing, fees, retention, provider disclosures and plan configuration.
12. Promote the same migrations/build to production only after the staging completion matrix has no launch blocker; never use this run's test transaction as production evidence.

## Rollback / recovery

Application rollback is a previous immutable deployment. Database migrations are additive; do not destructively down-migrate after customer writes. Disable new routes/features, restore configuration, and use the pre-migration snapshot only when data-loss implications are explicitly approved. Reconcile Stripe/Duffel/provider records before retrying any ambiguous operation.
