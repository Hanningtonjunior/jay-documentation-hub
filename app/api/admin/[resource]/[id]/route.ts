import { NextRequest, NextResponse } from "next/server";
import { adminResources, leadStatuses } from "@/lib/admin-resources";
import { requireAdmin } from "@/lib/auth";
import { sendStatusUpdateEmail } from "@/lib/email";
import { auditLog } from "@/lib/logging";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

type Params = { params: Promise<{ resource: string; id: string }> };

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
  const payload = normalizePayload(body as Record<string, unknown>, config);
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
  const { data, error } = await supabase.from(config.table).update(payload).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });

  await auditLog({ actorId: user.id, action: "update", entityTable: config.table, entityId: id, metadata: payload });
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
    if (error) return NextResponse.json({ message: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ message: "Record not found." }, { status: 404 });
    await auditLog({ actorId: user.id, action: "archive", entityTable: config.table, entityId: id });
    return NextResponse.json({ ok: true, archived: true });
  }

  const { data, error } = await supabase.from(config.table).delete().eq("id", id).select("id").maybeSingle();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ message: "Record not found." }, { status: 404 });

  await auditLog({ actorId: user.id, action: "delete", entityTable: config.table, entityId: id });
  return NextResponse.json({ ok: true });
}
