# Post-Launch Monitoring Checklist

## Daily During First Week

- Review Vercel deployment logs.
- Review Supabase Auth and API errors.
- Confirm new leads arrive in admin tables.
- Confirm Resend delivery and bounce logs.
- Confirm Stripe webhook delivery success.
- Confirm document uploads are stored in the private bucket.

## Weekly

- Run `npm audit`.
- Review failed form submissions.
- Review abandoned Stripe Checkout sessions.
- Export and review CRM pipeline metrics.
- Check GA4 conversion events and WhatsApp click volume.
- Confirm backup jobs completed.

## Monthly

- Run a dependency update review.
- Run Lighthouse on Home, Services, Flight Request, Portal Login and Blog.
- Review admin account access.
- Review storage usage and signed URL audit logs.
- Test backup restore in a staging project.

## Incident Response

If suspicious access or data exposure is suspected:

1. Rotate Supabase service role key.
2. Rotate Stripe and Resend keys.
3. Disable affected admin accounts.
4. Review `audit_logs`, Vercel logs and Supabase logs.
5. Notify affected clients where legally required.
