# Stripe Setup Guide

1. Create or open a Stripe account.
2. Create a consultation product and recurring or one-time price. For this MVP, one-time price is recommended.
3. Copy the price ID into:

```bash
CONSULTATION_PRICE_ID=
```

4. Add Stripe keys:

```bash
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

5. Add a webhook endpoint:

```text
https://your-domain.com/api/stripe/webhook
```

6. Subscribe to:

```text
checkout.session.completed
```

7. Copy the webhook signing secret:

```bash
STRIPE_WEBHOOK_SECRET=
```

When checkout completes, the webhook marks the matching consultation as `paid`.
