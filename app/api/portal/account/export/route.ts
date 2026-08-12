import { NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";

const tables = ["profiles", "travellers", "trips", "flight_requests", "flight_bookings", "visa_requests", "visa_applications", "insurance_requests", "hotel_requests", "advisor_leads", "consultations", "service_requests", "documents", "invoices", "payments", "subscriptions", "communication_preferences", "notifications"];

export async function GET() {
  try {
    const user = await requireActiveUser(); const supabase = createSupabaseAdminClient(); const data: Record<string, unknown> = {};
    for (const table of tables) {
      const query = table === "profiles" ? supabase.from(table).select("*").eq("id", user.id) : supabase.from(table).select("*").eq("user_id", user.id);
      const result = await query; data[table] = result.error ? { unavailable: true } : result.data;
    }
    await auditLog({ actorId: user.id, action: "account_data_exported", entityTable: "profiles", entityId: user.id });
    return NextResponse.json({ exportedAt: new Date().toISOString(), accountId: user.id, data }, { headers: { "Content-Disposition": `attachment; filename="jay-account-export-${new Date().toISOString().slice(0, 10)}.json"` } });
  } catch { return NextResponse.json({ message: "Unable to export account data." }, { status: 401 }); }
}
