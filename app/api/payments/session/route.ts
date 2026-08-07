import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";

export async function GET(request: NextRequest) {
  if (!stripe) {
    return NextResponse.json(
      { message: "Stripe not configured." },
      { status: 500 }
    );
  }

  const sessionId =
    request.nextUrl.searchParams.get("session_id");

  if (!sessionId) {
    return NextResponse.json(
      { message: "Missing session_id." },
      { status: 400 }
    );
  }

  const session =
    await stripe.checkout.sessions.retrieve(sessionId);

  return NextResponse.json(session);
}