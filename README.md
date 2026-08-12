# Jay Documentation Hub

Production-ready MVP website for Jay Documentation Hub, built with Next.js 15, TypeScript, Tailwind CSS, Supabase, Stripe, Jay Mail, React Hook Form, Zod Validation and shadcn-style UI components.

## Features

- Public pages: Home, Services, Flight Request, Visa Assistance, Consultation, About, Contact and Blog
- Lead capture for flight requests, visa requests, contact messages and consultations
- Supabase-ready CRM tables with statuses, notes and tags
- Protected `/admin` route using Supabase Auth
- Full admin CRUD with search, filters, pagination and CSV export
- Client portal with request tracking, invoices and secure document vault
- Duffel flight search and order integration with persisted test/production provider responses
- Hotel inquiry and travel advisor lead capture
- WhatsApp quick actions and analytics tracking
- Stripe Checkout for paid consultations
- Custom invoice/payment history support
- Jay Mail template-based transactional emails
- SEO metadata, OpenGraph, Twitter cards, sitemap and robots.txt
- JSON-LD structured data, security headers, rate limiting, same-origin POST checks and Zod validation

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Project Structure

- `app/` - Next.js App Router pages and API routes
- `components/` - shared layout, forms and shadcn-style UI primitives
- `lib/` - validation, integrations, constants and utilities
- `supabase/` - SQL schema and sample seed data
- `docs/` - setup and deployment guides
- `public/jay-logo.png` - brand logo used across the site

## Phase 2

See `docs/phase2-setup.md` and `docs/test-plan.md` for the production hardening, portal, vault, CRM, Duffel, analytics and payment setup.

## Production Readiness

- `docs/completion-matrix.md`
- `docs/production-readiness-handoff.md`
- `docs/external-blockers.md`
- `docs/database-backups.md`
- `docs/performance-readiness.md`
- `docs/launch-checklist.md`
- `docs/post-launch-monitoring.md`
- `docs/final-deployment-report.md`

## Environment Variables

The UI can build without provider keys, but persistence, payments, airline booking and email endpoints remain unavailable and `/api/health` reports a degraded state until Supabase, Stripe, Duffel and all Jay Mail template variables are configured. Jay Mail configuration is server-only and documented in `docs/jay-mail-transactional.md`.
