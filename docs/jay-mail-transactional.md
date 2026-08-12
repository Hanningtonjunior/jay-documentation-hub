# Jay Mail transactional configuration

The Hub sends transactional email through Jay Mail only. Keep every value below in the server environment; never prefix any of these names with `NEXT_PUBLIC_`.

Core configuration:

```text
JAY_MAIL_API_URL=
JAY_MAIL_API_KEY=
JAY_MAIL_TIMEOUT_MS=10000
JAY_MAIL_SUPPORT_REPLY_TO=
```

Template registry:

```text
JAY_MAIL_TEMPLATE_CONSULTATION_REQUESTED=
JAY_MAIL_TEMPLATE_FLIGHT_REQUESTED=
JAY_MAIL_TEMPLATE_VISA_REQUESTED=
JAY_MAIL_TEMPLATE_HOTEL_REQUESTED=
JAY_MAIL_TEMPLATE_TRAVEL_ADVISOR_REQUESTED=
JAY_MAIL_TEMPLATE_DOCUMENT_UPLOADED=
JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED=
JAY_MAIL_TEMPLATE_FLIGHT_BOOKED=
JAY_MAIL_TEMPLATE_VISA_APPLICATION_CREATED=
JAY_MAIL_TEMPLATE_CONTACT_REQUESTED=
JAY_MAIL_TEMPLATE_STATUS_UPDATED=
JAY_MAIL_TEMPLATE_INVOICE_CREATED=
```

Each template value must be a positive numeric template ID owned by the Jay Mail workspace associated with `JAY_MAIL_API_KEY`. Missing or invalid template configuration safely skips that email after logging a server-side warning; it never rolls back the Hub business operation.

Do not configure Resend, SMTP, or SES credentials in the Hub. Sender identity and provider selection are managed by Jay Mail.

## Staging database boundary

Jay Mail staging must use Supabase project `hzowvbtgzukqlmazvtlm`. The retired project `kvcbvwlchhggmlkfqkhz` is rejected by the repository validator and must not be restored in any environment.

The following variables belong in the **Jay Mail staging service**, not in the Hub:

```text
DATABASE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Keep the four Jay Mail database values together: the database connection and public Supabase URL must both resolve to `hzowvbtgzukqlmazvtlm`, and both keys must be issued by that project. Never copy these credentials into `.env.local`, Vercel variables, logs, or documentation for the Hub.

Validate both sides without printing secret values:

```bash
npm run validate:jay-mail-staging -- --hub-env=.env.local --jay-mail-env=/secure/path/to/jay-mail/.env.staging
```

The command exits non-zero and reports variable names only when Hub variables are missing, template IDs are invalid, the database/public URLs disagree, or either URL points at the retired project. Because the Jay Mail repository is not part of this workspace, provider webhook ingestion, campaign/domain features, database migrations, and template asset changes must be completed in that service; see `docs/external-blockers.md` for the handoff.

Jay Mail templates should use an absolute HTTPS logo URL for `/jay-logo.png`, include `Jay Documentation Hub` as accessible fallback text, and render a text brand header if the image is missing or blocked. The Hub asset is present at `public/jay-logo.png`; template behavior remains owned and tested by Jay Mail.
