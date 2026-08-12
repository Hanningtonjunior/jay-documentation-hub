import { NextResponse } from "next/server";
import { environmentStatus } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { JAY_MAIL_TEMPLATE_ENV } from "@/lib/jay-mail-templates";

export const dynamic = "force-dynamic";

export async function GET() {
  const environment = environmentStatus();
  const jayMail = Boolean(
    process.env.JAY_MAIL_API_URL &&
    process.env.JAY_MAIL_API_KEY &&
    Object.values(JAY_MAIL_TEMPLATE_ENV).every((key) => process.env[key]?.trim()),
  );
  let database = false;
  if (environment.ready) {
    try {
      const supabase = createSupabaseAdminClient();
      const { error } = await supabase.from("flight_bookings").select("id").limit(1);
      database = !error;
    } catch {
      database = false;
    }
  }

  const ready = environment.ready && database;
  return NextResponse.json(
    {
      status: ready ? "ok" : "degraded",
      checks: {
        environment: environment.ready,
        database,
        stripe: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
        duffel: Boolean(process.env.DUFFEL_ACCESS_TOKEN),
        jayMail,
        documentScanner: Boolean(process.env.DOCUMENT_MALWARE_SCANNER),
      },
      timestamp: new Date().toISOString(),
    },
    {
      status: ready ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    },
  );
}
