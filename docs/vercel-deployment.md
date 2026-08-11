# Vercel Deployment Guide

1. Push this project to GitHub.
2. Import the repository into Vercel.
3. Set the framework preset to Next.js.
4. Add all variables from `.env.example` to Vercel Project Settings.
5. Set:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com
TRUSTED_ORIGINS=https://your-staging-domain.vercel.app
```

6. Deploy.
7. In Stripe, update the webhook URL to the Vercel production domain.
8. In Supabase Auth, add the production domain to allowed redirect URLs.
9. Add `https://your-domain.com/api/stripe/webhook` in Stripe.
10. Add GA4, Search Console, Clarity and Duffel environment variables if used.

## Production Checklist

- Run `npm run build` before deployment.
- Confirm `/sitemap.xml` and `/robots.txt` load.
- Submit test flight, visa and contact forms.
- Complete a Stripe test payment.
- Confirm Resend emails arrive.
- Confirm `/admin` redirects anonymous users and allows the Supabase admin user.
- Confirm `/portal` redirects anonymous users and allows authenticated clients.
- Confirm the private `document-vault` bucket exists.
- Confirm security headers are present in production responses.
