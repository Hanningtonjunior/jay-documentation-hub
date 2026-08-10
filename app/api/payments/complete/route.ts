import { NextResponse } from "next/server";

// Payment completion is intentionally webhook-only. This historical browser
// endpoint remains as an explicit non-mutating response for old clients.
export async function POST() {
  return NextResponse.json(
    {
      message: "Payment completion is processed by the signed Stripe webhook.",
    },
    { status: 410 },
  );
}
