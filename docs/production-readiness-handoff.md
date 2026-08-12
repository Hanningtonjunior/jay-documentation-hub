# Production readiness handoff

Date: 2026-08-12

The checked-in migrations are verified by static contracts but remain unapplied to the currently configured hosted Supabase project; a read-only probe confirms the new columns/tables are absent. Apply to an explicitly isolated staging project in the deployment sequence below.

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

1. Create an isolated backup/snapshot and verify rollback access.
2. Apply existing migrations in chronological order, then `20260812_01_service_cms.sql` and `20260812_02_premium_managed_services.sql` to staging.
3. Verify constraints, RLS policies, functions, triggers and the idempotent catalog; do not run production seed fixtures.
4. Configure staging environment values from `.env.example`, using test-mode Stripe/Duffel and exact staging origins.
5. Configure the separate Jay Mail staging project and pass `npm run validate:jay-mail-staging`.
6. Configure the document malware scanner; verify pending, clean and rejected paths.
7. Run `npm ci`, TypeScript, lint, tests, build, security audit, production-start/browser smoke and the single controlled acceptance transaction.
8. Obtain owner/counsel approval for legal content, pricing, fees, retention, provider disclosures and plan configuration.
9. Promote the same migrations/build to production, configure live credentials only in the production secret store, then run the post-deployment checklist without a live charge/order.
10. Monitor health, Stripe/Jay Mail/provider failures, reconciliation, rate limits and backups; keep the rollback window open.

## Rollback / recovery

Application rollback is a previous immutable deployment. Database migrations are additive; do not destructively down-migrate after customer writes. Disable new routes/features, restore configuration, and use the pre-migration snapshot only when data-loss implications are explicitly approved. Reconcile Stripe/Duffel/provider records before retrying any ambiguous operation.
