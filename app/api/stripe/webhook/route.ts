import { NextRequest } from "next/server";
import { handleStripeWebhook } from "@/lib/stripe-webhooks";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleStripeWebhook(request);
}
