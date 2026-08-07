# Security Notes

This MVP includes:

- Server-side Zod validation for all public lead endpoints
- React Hook Form client validation
- Same-origin POST checks as CSRF protection for JSON form endpoints
- In-memory rate limiting suitable for MVP and single-instance deployments
- Supabase RLS policies
- Server-only use of Supabase service role keys
- Stripe webhook signature verification
- Environment-variable based secrets

For high-traffic production, replace in-memory rate limiting with Redis or Vercel KV.
