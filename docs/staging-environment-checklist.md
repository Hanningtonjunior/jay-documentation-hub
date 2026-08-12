# Hub staging environment checklist

Configure these only in the **staging** Vercel project. Never copy production keys, provider accounts, or database URLs into staging.

| Variable | Classification | Staging requirement |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | browser-safe | Canonical staging URL: `https://jay-documentation-hub-staging.vercel.app` |
| `TRUSTED_ORIGINS` | request-security config | Exact comma-separated origins; include the staging URL, no wildcard |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser-safe | Hub staging Supabase project only |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | Matching Hub staging project only |
| `DEPLOYMENT_ENV` | operator safety gate | Must be exactly `staging` |
| `EXPECTED_HUB_SUPABASE_PROJECT_REF` | operator safety gate | Project ref verified in Supabase Dashboard as the isolated Hub staging project |
| `HUB_STAGING_DATABASE_URL` | operator-only secret | Direct or pooled connection for the same Hub staging project; used for migration operations only |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | server-only, test-only | Stripe test-mode keys and staging webhook endpoint |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | browser-safe, test-only | Stripe test publishable key |
| `CONSULTATION_PRICE_ID` | server-only, test-only | Stripe test-mode price ID |
| `DUFFEL_ACCESS_TOKEN` | server-only, test-only | Duffel sandbox token only |
| `DUFFEL_TIMEOUT_MS`, `FLIGHT_MARKUP_PERCENT`, `DEFAULT_PHONE_COUNTRY_CODE` | optional server config | Use staging-safe defaults |
| `JAY_MAIL_API_URL`, `JAY_MAIL_API_KEY` | server-only | Jay Mail staging endpoint and key only |
| `JAY_MAIL_SUPPORT_REPLY_TO` | server-only | Staging-controlled reply-to address |
| `JAY_MAIL_TEMPLATE_*` | server-only | Valid template IDs in the Jay Mail staging workspace |
| `DOCUMENT_BUCKET`, `MAX_UPLOAD_BYTES` | server-only | Private `document-vault`, `10485760` maximum unless intentionally changed |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | optional server config | Keep protections enabled |

`JAY_MAIL_TEMPLATE_*` includes consultation, flight, visa, hotel, travel-advisor, document-uploaded, payment-received, flight-booked, visa-application-created, contact-requested, status-updated, invoice-created, and managed-service-requested templates listed in `.env.example`. The staging validator requires every listed template ID.

Trip Assistance has no additional secret. It uses the existing Supabase server credentials and private document bucket.

Before any staging mutation, run `npm run validate:hub-staging -- --env=.env.staging`. The command prints classifications and project-match booleans without printing credential values, and fails closed on live provider keys, a production origin, or mismatched Supabase projects.
