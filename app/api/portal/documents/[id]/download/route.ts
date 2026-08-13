import { NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth";
import { documentDownloadDecision } from "@/lib/document-security";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";

type Params = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Params) {
  const user = await requireActiveUser();
  const { id } = await params;
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("documents").select("file_path, malware_scan_status, deleted_at").eq("id", id).eq("user_id", user.id).is("deleted_at", null).single();
  if (error || !data) return NextResponse.json({ message: "Document not found." }, { status: 404 });
  const decision = documentDownloadDecision(data.malware_scan_status);
  if (!decision.allowed) return NextResponse.json({ message: decision.message, code: decision.code }, { status: decision.status });

  const bucket = process.env.DOCUMENT_BUCKET || "document-vault";
  const { data: signed, error: signedError } = await supabase.storage.from(bucket).createSignedUrl(data.file_path, 60);
  if (signedError) return NextResponse.json({ message: "Unable to prepare the download." }, { status: 500 });

  await auditLog({ actorId: user.id, action: "document_download", entityTable: "documents", entityId: id });
  return NextResponse.json({ url: signed.signedUrl });
}
