import { NextResponse } from "next/server";
import { runStagingPreflight } from "@/lib/staging-preflight";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET() {
  const preflight = await runStagingPreflight();
  return NextResponse.json(
    { status: preflight.ready ? "ready" : "blocked", ...preflight },
    { status: preflight.ready ? 200 : 503, headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
