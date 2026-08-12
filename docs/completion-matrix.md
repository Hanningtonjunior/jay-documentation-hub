# Production completion matrix

Updated: 2026-08-13. Checkpoint `d1b86fc98901ce6ea276883bf62850973da10fde` contains the launch-critical implementation. Evidence commands and exact external blockers are maintained in `docs/production-readiness-handoff.md` and `docs/external-blockers.md`.

| System | Implemented in repository | Local verification | External state required |
| --- | --- | --- | --- |
| Origin / CSRF / API auth | Exact origin allowlist; mutation requests fail closed; protected API namespaces return explicit authorization responses before route logic | 9 origin cases; production smoke returned `401` for unauthenticated protected APIs, `400` for invalid Stripe signature | Configure staging `NEXT_PUBLIC_SITE_URL` and exact `TRUSTED_ORIGINS` |
| Service CMS | Full fields, draft/publish/unpublish/archive, order, safe archive, public fallback, ten-service idempotent catalogue | TypeScript, contract tests, build | Apply migration and owner-review/publish content |
| Jay Mail Hub integration | Template-only API, stable event keys, retries/provider failures, project-ref validator, all 13 event-template IDs required | Contract suite, no real calls; staging validator lists all missing values | Hub Jay Mail variables and separate Jay Mail staging service on project `hzowvbtgzukqlmazvtlm` |
| Flight search / checkout | Real Duffel offers, refresh, expiry/price check, passenger mapping, server markup, Stripe payment-before-order, durable states and admin retry | Contract/static tests; production build; Duffel search `liveMode:false` | Controlled Duffel + Stripe test transaction after staging gates pass |
| Seats / ancillaries | Unsupported seat maps fail safely; only actual Duffel `available_services` can be selected, revalidated, priced and ordered | TypeScript/build | Carrier/offer must return supported services; credentialed E2E |
| Payments / webhooks | Raw-body Stripe signature, atomic event claim, payment validation, async failure/expiry, refunds, disputes, replay safety | Contract/static tests | Stripe test webhook secret and replay acceptance |
| Invoices / reconciliation | Unique invoice numbers, supplier/customer/markup/tax/refund fields, payment and provider references, admin resources | Migration contract tests | Migration and staging data verification |
| Premium | Configurable plans, subscriptions, history, grace/cancel state, Stripe checkout/portal, server entitlement resolution, traveller/storage limits | Contract tests and build; Stripe test API reports zero active recurring prices | Owner chooses commercial amounts/currency, creates Stripe test prices and maps IDs |
| Managed services | Persisted intake, honest quote/payment/assignment states, supplier terms, customer/admin tracking, priority plan rules | TypeScript/build | Operational staff, provider accounts and owner policy decisions |
| Customer account | Registration/verification, sign-in/reset, dashboard, billing, preferences, data export, deletion request | TypeScript/build | Supabase Auth email settings and staging browser acceptance |
| Documents | Type/size/magic-byte checks, ownership, private storage, retention review, quarantine and clean-only download | Static/contract checks | Malware scanner must update quarantine status; retention decision |
| Staff / agent | Role-aware route, assignment/agent-scoped queues, suspension checks, supporting RLS functions | Migration/static checks | Staff/agent accounts and assignment workflow acceptance |
| Cancellation/refund | Customer request capture, policy snapshot, open-request dedupe, admin review resource, status/audit fields | TypeScript/build | Supplier review and Stripe/Duffel actions remain intentionally manual |
| SEO / consent / legal | Metadata, sitemap, robots exclusions, structured data, consent-gated analytics, expanded owner-review legal drafts | Build and audit | Counsel/owner approval and jurisdiction choices |
| Security / operations | RLS migrations, authorization, headers, rate limiting, audit logs, health endpoint, backup/incident docs, fail-closed staging guard | TypeScript, ESLint, tests, 44-page build, 20-page production browser smoke, protected-API negative tests, prod/full npm audit: 0 vulnerabilities | Isolated staging identity/DB URL; migration/RLS acceptance; distributed controls/backups |
| Jay Mail premium service | Hub handoff and strict staging project validation only | Validator/contract tests | Separate Jay Mail repository, provider credentials and domain/registrar approvals |

## Consciously deferred, non-launch-critical

- Instant hotel, insurance, transfer and eSIM supplier adapters remain behind honest managed-request workflows. Provider approvals are not required for the managed MVP.
- Rich WYSIWYG email and document builders, campaign conversion attribution, and full team commission payouts belong to the separate Jay Mail/provider roadmap. They are not represented as live Hub features.
- A full customer-facing invoice PDF renderer can follow the printable invoice/itinerary records; invoice identity and reconciliation fields are already durable.
