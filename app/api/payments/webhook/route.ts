import { NextRequest } from "next/server";
import { handleStripeWebhook } from "@/lib/stripe-webhooks";

export const dynamic = "force-dynamic";

// Kept as an alias for deployments whose Stripe endpoint is already configured
// to this historical path. Both routes use the same signed, idempotent handler.
export async function POST(request: NextRequest) {
  return handleStripeWebhook(request);
}
