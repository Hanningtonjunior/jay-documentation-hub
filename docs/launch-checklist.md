# Launch Checklist

## Critical Flight Booking Deployment

- Apply every migration in `supabase/migrations` in chronological order. Confirm that `20260810_flight_booking_production.sql` completes successfully.
- Configure exactly one Stripe webhook destination at `https://<production-domain>/api/stripe/webhook` for `checkout.session.completed`. Do not register the historical `/api/payments/webhook` alias as a second destination.
- Configure all required variables from `.env.example` in Vercel. Use server-only scopes for the Supabase service-role key, Stripe secret/webhook keys, Duffel token, and Jay Mail API key.
- Configure Jay Mail templates for `JAY_MAIL_TEMPLATE_INVOICE_CREATED`, `JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED`, and `JAY_MAIL_TEMPLATE_FLIGHT_BOOKED`.
- Confirm `GET /api/health` returns HTTP 200 after deployment.
- With a Duffel test-mode token and sufficient test balance, run `npm run test:duffel-order`. This creates a real Duffel test order and must never be run with a live token.
- Complete a Stripe test checkout and verify one row each in `payments`, `flight_bookings`, and `duffel_orders`; verify the booking appears in both portal and admin views.
- Replay the same Stripe event and refresh the success page; confirm no second Duffel order or confirmation email is created.

## Security

- `npm audit` returns zero vulnerabilities.
- `npm run typecheck` passes.
- `npm run build` passes.
- Supabase production project has all migrations applied.
- RLS is enabled on every application table.
- Admin users have `profiles.role` set to `admin` or `owner`.
- Service role key is present only in server environments.
- Stripe webhook signature secret is configured.
- Document vault bucket is private.

## Integrations

- Supabase Auth email/password enabled.
- Resend sending domain verified.
- Stripe Checkout tested in live or test mode.
- Duffel token configured if live flight pricing is required.
- GA4, Search Console and Clarity variables configured.

## Content and Compliance

- Privacy Policy reviewed.
- Terms of Service reviewed.
- Cookie Policy reviewed.
- Refund Policy reviewed.
- Contact email and WhatsApp number verified.

## Functional Smoke Tests

- Submit flight request.
- Submit visa request.
- Submit hotel inquiry.
- Submit advisor inquiry.
- Book consultation payment.
- Login to admin and export CSV.
- Login to portal and upload/download a document.

## DNS and Deployment

- Production domain points to Vercel.
- Supabase redirect URLs include production domain.
- Stripe webhook URL uses production domain.
- `NEXT_PUBLIC_SITE_URL` is the production URL.
