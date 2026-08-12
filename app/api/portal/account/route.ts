import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { auditLog } from "@/lib/logging";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

const preferences = z.object({ fullName: z.string().trim().max(160), serviceUpdates: z.boolean(), marketingEmail: z.boolean() });
const deletion = z.object({ action: z.literal("request_deletion"), reason: z.string().trim().max(1000).optional().default("") });

export async function PATCH(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireActiveUser(); const parsed = preferences.safeParse(await request.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ message: "Invalid preferences." }, { status: 400 });
  const supabase = createSupabaseAdminClient(); const now = new Date().toISOString();
  const [profile, preference] = await Promise.all([
    supabase.from("profiles").update({ full_name: parsed.data.fullName || null }).eq("id", user.id),
    supabase.from("communication_preferences").upsert({ user_id: user.id, service_updates: parsed.data.serviceUpdates, marketing_email: parsed.data.marketingEmail, marketing_consent_at: parsed.data.marketingEmail ? now : null, unsubscribed_at: parsed.data.marketingEmail ? null : now }, { onConflict: "user_id" }),
  ]);
  if (profile.error || preference.error) return NextResponse.json({ message: "Preferences could not be saved." }, { status: 500 });
  await auditLog({ actorId: user.id, action: "account_preferences_updated", entityTable: "profiles", entityId: user.id }); return NextResponse.json({ ok: true });
}

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireActiveUser(); const parsed = deletion.safeParse(await request.json().catch(() => null)); if (!parsed.success) return NextResponse.json({ message: "Invalid account request." }, { status: 400 });
  const supabase = createSupabaseAdminClient(); const { data: existing } = await supabase.from("account_deletion_requests").select("id, status").eq("user_id", user.id).in("status", ["requested", "verified", "scheduled"]).maybeSingle();
  if (existing) return NextResponse.json({ data: existing, duplicate: true });
  const { data, error } = await supabase.from("account_deletion_requests").insert({ user_id: user.id, reason: parsed.data.reason || null }).select("id, status").single(); if (error) return NextResponse.json({ message: "Deletion request could not be saved." }, { status: 500 });
  await auditLog({ actorId: user.id, action: "account_deletion_requested", entityTable: "account_deletion_requests", entityId: data.id }); return NextResponse.json({ data }, { status: 201 });
}
