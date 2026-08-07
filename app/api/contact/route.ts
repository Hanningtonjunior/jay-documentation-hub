import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { sendLeadEmails } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { contactSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const ip = (await headers()).get("x-forwarded-for") || "local";
  if (!rateLimit(`contact:${ip}`).ok) {
    return NextResponse.json({ message: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const parsed = contactSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid form submission.", errors: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const payload = {
    name: data.name,
    email: data.email,
    phone: data.phone || null,
    message: data.message,
    status: "New"
  };

  let contactId: string | null = null;

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const supabase = createSupabaseAdminClient();
    const { data: created, error } = await supabase
      .from("contact_messages")
      .insert(payload)
      .select("id")
      .single();
    if (error) return NextResponse.json({ message: error.message }, { status: 500 });
    contactId = created.id;
  }

  if (contactId) {
    await sendLeadEmails(data.email, data.message, contactId, data.name);
  }
  return NextResponse.json({ message: "Message received." });
}
