# Direct Resend integration retired

The Hub no longer connects to Resend or any other email provider directly. Do not configure `RESEND_API_KEY`, SMTP credentials, or SES credentials in this application.

Transactional email is sent through the server-only Jay Mail API contract. See `docs/jay-mail-transactional.md` for the required Hub configuration and template registry.
