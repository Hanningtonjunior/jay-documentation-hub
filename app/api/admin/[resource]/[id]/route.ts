import { NextRequest, NextResponse } from "next/server";
import { adminResources, leadStatuses } from "@/lib/admin-resources";
import { requireAdmin } from "@/lib/auth";
import { sendStatusUpdateEmail } from "@/lib/email";
import { auditLog } from "@/lib/logging";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { calculateCustomerRefundMinor } from "@/lib/refund-calculation";
import { amountToMinor, minorToAmount } from "@/lib/flight-money";

type Params = { params: Promise<{ resource: string; id: string }> };

function updateAuditAction(table: string, previousStatus: unknown, nextStatus: unknown) {
  if (table === "refundability_rules") return "refundability_rule_changed";
  if (table === "refund_calculations") return "refund_calculation_changed";
  if (table === "credit_notes") return "credit_note_changed";
  if (table === "policy_versions" && previousStatus !== "published" && nextStatus === "published") return "policy_published";
  if (table === "policy_versions") return "policy_version_changed";
  return "update";
}

function normalizePayload(payload: Record<string, unknown>, config: (typeof adminResources)[string]) {
  const allowedFields = config.fields.map((field) => field.key);
  return Object.fromEntries(
    Object.entries(payload).filter(([key]) => allowedFields.includes(key)).map(([key, value]) => {
      if (key === "tags" && typeof value === "string") {
        return [key, value.split(",").map((tag) => tag.trim()).filter(Boolean)];
      }
      if (config.fields.find((field) => field.key === key)?.type === "json" && typeof value === "string") {
        try { return [key, JSON.parse(value)]; } catch { return [key, value]; }
      }
      if (value === "") return [key, null];
      return [key, value];
    })
  );
}

export async function PATCH(request: NextRequest, { params }: Params) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireAdmin();
  const { resource, id } = await params;
  const config = adminResources[resource];
  if (!config) return NextResponse.json({ message: "Unknown resource." }, { status: 404 });
  if (config.readOnly) return NextResponse.json({ message: "This resource is read-only." }, { status: 405 });

  const body: unknown = await request.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "Invalid payload." }, { status: 400 });
  }
  let payload = normalizePayload(body as Record<string, unknown>, config);
  if (config.table === "refundability_rules" && payload.supplier_refundable === false && payload.jay_service_fee_refundable === true && payload.jay_goodwill_risk_accepted !== true) {
    return NextResponse.json({ message: "Explicit Jay goodwill risk acceptance is required; supplier non-refundable conditions cannot be changed." }, { status: 400 });
  }
  for (const field of config.fields.filter((item) => item.type === "json")) {
    if (typeof payload[field.key] === "string") return NextResponse.json({ message: `${field.label} must contain valid JSON.` }, { status: 400 });
  }
  for (const field of config.fields.filter((item) => item.type === "status")) {
    const value = payload[field.key];
    if (value != null && !(config.statusOptions || leadStatuses).includes(String(value))) {
      return NextResponse.json({ message: `Invalid ${field.label.toLowerCase()}.` }, { status: 400 });
    }
  }
  const supabase = createSupabaseAdminClient();
  const { data: previous } = await supabase.from(config.table).select("*").eq("id", id).maybeSingle();
  if (!previous) return NextResponse.json({ message: "Record not found." }, { status: 404 });
  if (config.table === "refund_calculations") {
    const next = { ...previous, ...payload };
    const { data: booking } = await supabase.from("flight_bookings").select("customer_amount, currency, invoice_id").eq("id", String(next.booking_id || "")).maybeSingle();
    if (!booking || booking.invoice_id !== next.invoice_id || String(booking.currency).toUpperCase() !== String(next.currency).toUpperCase()) {
      return NextResponse.json({ message: "Booking, invoice and currency do not match." }, { status: 400 });
    }
    try {
      const currency = String(next.currency).toUpperCase();
      const result = calculateCustomerRefundMinor({
        customerPaidMinor: amountToMinor(booking.customer_amount, currency),
        supplierReturnedMinor: amountToMinor(String(next.supplier_returned_amount || 0), currency),
        supplierPenaltyMinor: amountToMinor(String(next.supplier_penalty_amount || 0), currency),
        thirdPartyNonRefundableMinor: amountToMinor(String(next.third_party_nonrefundable_amount || 0), currency),
        jayServiceFeeMinor: amountToMinor(String(next.jay_nonrefundable_service_fee_amount || 0), currency),
      });
      payload = { ...payload, customer_refund_amount: minorToAmount(result.refundMinor, currency), calculation_snapshot: result };
    } catch {
      return NextResponse.json({ message: "Refund amounts must be valid non-negative currency values." }, { status: 400 });
    }
  }
  const { data, error } = await supabase.from(config.table).update(payload).eq("id", id).select("*").single();
  if (error) {
    console.error("Admin resource update failed", { resource, code: error.code });
    return NextResponse.json({ message: "The admin record could not be saved." }, { status: 500 });
  }

  await auditLog({ actorId: user.id, action: updateAuditAction(config.table, previous?.status, payload.status), entityTable: config.table, entityId: id, metadata: payload });
  if (payload.status && previous?.status !== payload.status && data.email) {
    await sendStatusUpdateEmail(
      data.email,
      String(payload.status),
      config.title.toLowerCase(),
      resource,
      id,
    );
  }
  return NextResponse.json({ data });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireAdmin();
  const { resource, id } = await params;
  const config = adminResources[resource];
  if (!config) return NextResponse.json({ message: "Unknown resource." }, { status: 404 });
  if (config.readOnly) return NextResponse.json({ message: "This resource cannot be deleted." }, { status: 405 });

  const supabase = createSupabaseAdminClient();
  if (config.archiveInsteadOfDelete) {
    const { data, error } = await supabase
      .from(config.table)
      .update({ status: "archived" })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("Admin resource archive failed", { resource, code: error.code });
      return NextResponse.json({ message: "The admin record could not be archived." }, { status: 500 });
    }
    if (!data) return NextResponse.json({ message: "Record not found." }, { status: 404 });
    await auditLog({ actorId: user.id, action: "archive", entityTable: config.table, entityId: id });
    return NextResponse.json({ ok: true, archived: true });
  }

  const { data, error } = await supabase.from(config.table).delete().eq("id", id).select("id").maybeSingle();
  if (error) {
    console.error("Admin resource delete failed", { resource, code: error.code });
    return NextResponse.json({ message: "The admin record could not be deleted." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ message: "Record not found." }, { status: 404 });

  await auditLog({ actorId: user.id, action: "delete", entityTable: config.table, entityId: id });
  return NextResponse.json({ ok: true });
}
