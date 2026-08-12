import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { getEntitlementSnapshot } from "@/lib/entitlements";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { auditLog } from "@/lib/logging";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

const allowedSlugs = new Set([
  "travel-insurance", "airport-transfers", "cv-resume-cover-letters", "translations",
  "documentation-support", "residency-immigration-guidance", "esim",
]);

const schema = z.object({
  serviceSlug: z.string().trim().min(2).max(100),
  customerName: z.string().trim().min(2).max(160),
  phone: z.string().trim().max(40).optional().default(""),
  details: z.string().trim().min(20).max(5000),
  destination: z.string().trim().max(160).optional().default(""),
  startDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional().default(""),
  deadline: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional().default(""),
  budget: z.string().trim().max(160).optional().default(""),
  consent: z.literal(true),
  disclaimerAccepted: z.boolean().optional().default(false),
});

export async function GET() {
  try {
    const user = await requireActiveUser();
    const { data, error } = await createSupabaseAdminClient().from("service_requests")
      .select("id, reference, service_slug, status, priority, customer_notes, quote_amount, quote_currency, payment_status, due_at, created_at, updated_at")
      .eq("user_id", user.id).order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error && error.message === "Unauthorized" ? "Authentication required." : "Unable to load service requests." }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    const user = await requireActiveUser();
    if (!rateLimit(`service-request:${user.id}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success || !allowedSlugs.has(parsed.data?.serviceSlug || "")) {
      return NextResponse.json({ message: "Service request details are invalid.", errors: parsed.success ? undefined : parsed.error.flatten() }, { status: 400 });
    }
    if (parsed.data.serviceSlug === "residency-immigration-guidance" && !parsed.data.disclaimerAccepted) {
      return NextResponse.json({ message: "Acknowledge the non-legal-advice boundary before submitting." }, { status: 400 });
    }
    if (parsed.data.serviceSlug === "travel-insurance" && !parsed.data.disclaimerAccepted) {
      return NextResponse.json({ message: "Acknowledge the third-party insurer disclosure before submitting." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const { data: service } = await supabase.from("services").select("id, title, status").eq("slug", parsed.data.serviceSlug).maybeSingle();
    if (!service || service.status !== "published") return NextResponse.json({ message: "This service is not accepting requests." }, { status: 409 });
    const entitlement = await getEntitlementSnapshot(user.id);
    const priority = entitlement.features.priority_support ? "priority" : "normal";
    const { data, error } = await supabase.from("service_requests").insert({
      user_id: user.id,
      service_id: service.id,
      service_slug: parsed.data.serviceSlug,
      customer_name: parsed.data.customerName,
      customer_email: user.email,
      customer_phone: parsed.data.phone || null,
      priority,
      intake: {
        details: parsed.data.details,
        destination: parsed.data.destination || null,
        startDate: parsed.data.startDate || null,
        deadline: parsed.data.deadline || null,
        budget: parsed.data.budget || null,
        disclaimerAccepted: parsed.data.disclaimerAccepted,
        documentUploadConsent: parsed.data.consent,
      },
    }).select("id, reference").single();
    if (error || !data) throw new Error(`Unable to save service request: ${error?.message || "unknown error"}`);
    await supabase.from("service_request_events").insert({ service_request_id: data.id, actor_id: user.id, event_type: "request_received", to_status: "received", customer_visible: true, message: "Your request has been received for review." });
    await auditLog({ actorId: user.id, action: "service_request_created", entityTable: "service_requests", entityId: data.id, metadata: { serviceSlug: parsed.data.serviceSlug, priority } });
    if (user.email) await sendJayMailEvent({
      event: "service.requested",
      to: user.email,
      variables: { requestId: data.id, reference: data.reference, serviceName: service.title, customerName: parsed.data.customerName },
      idempotencyKey: jayMailIdempotency.serviceRequested(data.id),
    });
    return NextResponse.json({ data: { id: data.id, reference: data.reference } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Service request failed.";
    const status = message === "Unauthorized" ? 401 : message === "Account suspended" ? 403 : 500;
    return NextResponse.json({ message: status === 500 ? "Unable to submit the service request." : message }, { status });
  }
}
