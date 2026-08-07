# Launch Checklist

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
