# Final Deployment Report

Date: 2026-06-21

## Security Status

- Next.js upgraded from vulnerable `15.0.4` to secure latest 15.x registry release `15.5.19`.
- `npm audit` returns zero vulnerabilities after PostCSS override.
- Admin authorization now fails closed and requires `profiles.role` of `admin` or `owner`.
- Mutating admin, portal, payment and Duffel order routes enforce same-origin checks.
- Rate limiting is applied to public forms, Duffel search/order, payments and document uploads.
- Supabase production hardening migration enables RLS and role-aware policies across application tables.
- Document vault uses a private bucket, 10 MB default upload limit, restricted MIME types, ownership checks and 60-second signed download URLs.
- Stripe webhook verifies signatures and records idempotent payment history.

## Performance Status

- Public pages remain mostly static.
- Protected admin and portal pages are dynamic only where needed.
- Bundle analyzer is available with `npm run analyze`.
- Next Image is used for the logo/brand image.
- Caching strategy is documented in `docs/performance-readiness.md`.

## Build Status

- Verified locally:

```bash
npm audit --json
# 0 vulnerabilities

npm run typecheck
# passed

npm run build
# passed on Next.js 15.5.19
```

Production build generated 33 app routes successfully.

## Remaining Risks

- Legal policies are implementation-ready templates and should be reviewed by counsel.
- In-memory rate limiting is acceptable for MVP, but Redis/Vercel KV is recommended for horizontal scaling.
- Duffel live booking requires production credentials and end-to-end test bookings.
- Portal request ownership depends on correctly assigning `user_id` to lead records.
- Supabase backup restore drills must be performed outside this local codebase.
- NPM install scripts for `sharp` and `unrs-resolver` remain pending approval in this local environment; Vercel typically handles these during install.

## Recommended Improvements

- Add Redis-backed rate limiting.
- Add Sentry or Logtail for production exception monitoring.
- Add explicit admin activity dashboards over `audit_logs`.
- Add email preference/unsubscribe handling for non-transactional campaigns.
- Add Playwright smoke tests for launch-critical flows.
