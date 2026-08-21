# Staging product correction — 21 August 2026

Scope: the linked `jay-documentation-hub-staging` repository and isolated staging services only. Real production was not contacted or modified.

## Implementation matrix

| Defect | Proven cause | Corrected surfaces | Database/provider impact | Verification |
|---|---|---|---|---|
| Header controls lose contrast | Transparent controls assumed a dark background while the fixed header crosses light sections | `Navbar`, `NavButton`, `MobileMenu` | None | Desktop/mobile visual, focus, Escape and tap audit |
| Dubai/DXB returns no results | Static source was valid, but Fuse matching did not normalize combined labels; loading and no-result states were conflated | `airport-search`, `useAirportSearch`, `AirportAutocomplete` | None | Exact IATA, city, partial, combined label, empty, debounce/cancel and browser interaction |
| Customer offer leaks internal price data | Offer API spread the raw Duffel offer and returned supplier/markup fields | offer API and customer types | No schema change; Duffel read only | Customer-response contract and secret/margin scan |
| Checkout total can become stale | Browser-held offer/service prices were not cryptographically bound to the Stripe amount | revalidation, pricing, checkout | Persisted internal/customer snapshots; Stripe amount is authoritative minor units | Repricing, unsupported service and amount-equality tests |
| Extras/preferences disappear | Service IDs and passenger preferences lacked a durable validated snapshot | extras, passenger form, revalidation, Duffel passenger/order mapping | New preference and confirmed-ancillary snapshots; Duffel PATCH for supported loyalty | Supported, unavailable, repriced and requested-not-guaranteed contracts |
| Payment/booking/ticket labels contradict | One overloaded `status` drove all customer claims, and quoted total was always called paid | webhook, fulfillment, portal, success page | Separate payment, booking and ticket state columns | Transition/recovery and terminology tests |
| Invoice/itinerary/e-ticket conflated | One itinerary download included financial wording and no artifact model existed | authenticated artifact routes, portal, email events | `booking_artifacts` table; invoice issued after order; e-ticket only with real tickets | Route contracts and browser audit |
| Invoice references are UUIDs/legacy-only | Existing numbers used `JAY-YYYY-*` and customer emails received provider IDs | invoice trigger, dashboard, artifacts, Jay Mail variables | Atomic PostgreSQL sequence with A…Z→AA rollover; old numbers immutable | Start, rollover, uniqueness/concurrency model tests |
| Refund policy is not operationally governed | Only change requests existed; supplier rules and Jay goodwill risk were not separately modeled | admin resources, refund calculator, policy | Four additive governance tables, constraints, RLS and audits | Refund cap/waiver and policy acknowledgement tests |
| Policies are fragmented | Four standalone pages omitted booking/provider/document/subscription duties | `/policies`, 14 versioned pages, redirects, footer, signup/upload/pricing links | Version catalogue and published workflow | Route/build/browser inventory |
| Optional document association rejects literal empty values | `String(formData.get(...))` preserved `"undefined"` and `"null"`; UI sent no owned selectors | document API and vault | No schema change | Standalone, normalization, UUID/ownership and clean-only download contracts |
| Transactional messages overclaim or expose identifiers | Invoice mail was sent before payment; payment reference used Stripe IDs; ticketing had no distinct notification | webhook, fulfillment, Jay Mail event variables | No Jay Mail service/template mutation | Verified-event ordering, idempotency and terminology tests |
| Admin lacks recovery/financial context | Generic resource pages did not expose the split state or reconciliation snapshots | admin resources/detail/actions | Uses the new governance/snapshot fields | Role-gated build and static contract checks |

## Customer/admin data boundary

Customer APIs return the airline itinerary, final total, selected extras, public fare conditions and public booking/invoice references. They never return supplier net price, markup basis points, markup amount, internal margin, raw provider errors, Stripe/Duffel internal IDs or database URLs. Admin routes require the existing server-side admin guard and can view the reconciliation snapshot, supplier components, markup rule, provider ledger state and sanitized recovery code. Raw keys and database credentials are never persisted in admin tables.

## State transitions

| Event | Payment | Booking | Ticket | Customer artifact |
|---|---|---|---|---|
| Checkout created | pending | payment_pending | not_issued | none |
| Signed Stripe webhook verified | paid | payment_pending | not_issued | payment receipt only |
| Duffel order claimed | paid | order_processing | not_issued | none |
| Duffel order confirmed, no ticket document | paid | booked | pending | invoice + booking confirmation + itinerary |
| Ticket document returned | paid | booked | ticketed | e-ticket added |
| Safe supplier failure | paid | booking_failed | not_issued | clear recovery state |
| Ambiguous supplier outcome | paid | manual_review | not_issued | retry blocked pending reconciliation |
| Partial/full refund | partially_refunded/refunded | unchanged or cancelled | unchanged/refunded | immutable invoice + refund calculation/credit note |

Stripe browser redirects never advance payment state. The signed webhook records payment idempotently; fulfillment claims the booking under a database lock; artifact and notification writes follow durable order persistence.

## Additive migration

`supabase/migrations/20260821_staging_product_correction.sql` preserves UUID primary keys, legacy invoice numbers and all historical records. It adds the explicit states and snapshots, artifact/refund/policy tables, RLS, constraints and idempotent RPC replacements. It replaces only the new-invoice number trigger; issued numbers remain immutable. No reset, truncation, historical migration replay or destructive seed is used.

The migration has **not** been applied. The local environment has no pinned staging database URL, and the attempt to retrieve the linked stable-target environment was denied by the platform’s sensitive-environment control. Therefore migration history could not be inspected to the required standard, and the application/deployment gate remains closed.

## Verification evidence

- TypeScript: passed.
- Changed-file ESLint: passed without warnings after cleanup.
- Automated tests: passed; provider calls `0`.
- Production build: passed; 59 static/generated pages, including all 14 policy pages and three authenticated artifact routes.
- Functionality audit: passed; 36 pages, 38 API routes and 202 source files checked.
- Browser audit: passed; 35 public pages, protected redirects, desktop actions and mobile navigation.
- Targeted browser: desktop and 390×844 mobile; meaningful content, no Next error overlay or captured console errors; Dubai combined-label result, selection and clear behavior passed.
- `git diff --check`: passed.
- Credential-shaped secret scan excluding ignored environment/build folders: passed.
- Stripe charges/payments created: `0`; Duffel orders created: `0`; outbound messages sent: `0`; refunds created: `0`.

## Remaining gates

1. An authorized operator must provide or run a safe staging-only migration-history inspection and apply the reviewed additive migration.
2. Deploy only after the migration succeeds and the enhanced staging preflight reports `productCorrectionReady: true` with 14 published policies.
3. A verified synthetic staging user and authorized test email address are still required for the single controlled Stripe-test/Duffel-sandbox acceptance transaction.
4. Jay Mail owns the visual HTML/plain-text template implementation. Hub event contracts and secure variables are corrected here, but the 13 template designs require review in that separate staging service; no Jay Mail mutation was justified.
5. Qualified legal review is required for Kuwait, Uganda and every intended consumer market before real production.
