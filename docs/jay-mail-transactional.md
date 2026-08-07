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
