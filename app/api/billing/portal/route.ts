import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    const user = await requireActiveUser();
    if (!stripe) return NextResponse.json({ message: "Subscription billing is not configured." }, { status: 503 });
    const { data } = await createSupabaseAdminClient().from("profiles").select("stripe_customer_id").eq("id", user.id).maybeSingle();
    if (!data?.stripe_customer_id) return NextResponse.json({ message: "No Stripe billing account is connected." }, { status: 404 });
    const session = await stripe.billingPortal.sessions.create({ customer: data.stripe_customer_id, return_url: siteUrl("/portal/billing") });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to open billing management.";
    return NextResponse.json({ message }, { status: message === "Unauthorized" ? 401 : 500 });
  }
}
