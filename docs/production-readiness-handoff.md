# Production readiness handoff

Date: 2026-08-13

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
