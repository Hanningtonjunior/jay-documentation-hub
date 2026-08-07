# Jay Visa & Insurance Assistance MVP setup

1. Apply `supabase/migrations/20260804_trip_assistance_mvp.sql` after the existing migrations using the Supabase SQL editor or migration deployment workflow.
2. Confirm `document-vault` remains private and allows only PDFs, JPEGs, PNGs and WebP, with a 10 MB limit. The existing server routes use service-role credentials only on the server and return 60-second signed URLs.
3. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. The feature uses the existing `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DOCUMENT_BUCKET`, and `MAX_UPLOAD_BYTES` variables; no new environment variable is needed.
4. In Admin → Visa Rules, add rules only from official sources and set `verified_at` before activating them. Add requirements in `visa_rule_documents` through SQL or the next admin requirement editor. No sample rule is shipped.
5. Use Admin → Providers to register manual partners without entering credentials. Use Admin → Insurance Quotes to record a provider quote. Attach issued policy files through the private Document Vault and associate the document ID with `insurance_policies`.

The initial provider adapters are intentionally manual. Provider credentials and API payloads do not appear in browser code or admin resource responses.
