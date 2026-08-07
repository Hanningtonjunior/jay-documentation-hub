import { NextRequest, NextResponse } from "next/server";
import { adminResources } from "@/lib/admin-resources";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { auditLog } from "@/lib/logging";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

type Params = { params: Promise<{ resource: string }> };

function normalizePayload(payload: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(payload).map(([key, value]) => {
      if (key === "tags" && typeof value === "string") {
        return [key, value.split(",").map((tag) => tag.trim()).filter(Boolean)];
      }
      if (value === "") return [key, null];
      return [key, value];
    })
  );
}

export async function GET(request: NextRequest, { params }: Params) {
  const user = await requireAdmin();
  const { resource } = await params;
  const config = adminResources[resource];
  if (!config) return NextResponse.json({ message: "Unknown resource." }, { status: 404 });

  const supabase = createSupabaseAdminClient();
  const url = request.nextUrl;
  const page = Number(url.searchParams.get("page") || 1);
  const pageSize = Math.min(Number(url.searchParams.get("pageSize") || 10), 100);
  const search = url.searchParams.get("search")?.trim();
  const status = url.searchParams.get("status");
  const exportCsv = url.searchParams.get("export") === "csv";

  let query = supabase.from(config.table).select("*", { count: "exact" }).order("created_at", { ascending: false });

  if (search) {
    query = query.or(config.searchable.map((field) => `${field}.ilike.%${search}%`).join(","));
  }
  if (status && config.status) {
    query = query.eq("status", status);
  }
  if (!exportCsv) {
    const from = (page - 1) * pageSize;
    query = query.range(from, from + pageSize - 1);
  }

  const { data, count, error } = await query;
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });

  if (exportCsv) {
    await auditLog({ actorId: user.id, action: "export_csv", entityTable: config.table });
    return new NextResponse(toCsv((data || []) as Record<string, unknown>[]), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${resource}.csv"`
      }
    });
  }

  return NextResponse.json({ data, count, page, pageSize });
}

export async function POST(request: NextRequest, { params }: Params) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireAdmin();
  const { resource } = await params;
  const config = adminResources[resource];
  if (!config) return NextResponse.json({ message: "Unknown resource." }, { status: 404 });

  const payload = normalizePayload(await request.json());
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from(config.table).insert(payload).select("*").single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });

  await auditLog({ actorId: user.id, action: "create", entityTable: config.table, entityId: data.id, metadata: payload });
  return NextResponse.json({ data });
}
