import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { auditLog } from "@/lib/logging";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export async function GET() {
  const user = await requireUser();
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, document_type, file_name, file_size, expiry_date, verification_status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireUser();
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`document-upload:${ip}:${user.id}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });
  const formData = await request.formData();
  const file = formData.get("file");
  const documentType = String(formData.get("documentType") || "Other");
  const expiryDate = String(formData.get("expiryDate") || "") || null;
  const travellerId = String(formData.get("travellerId") || "") || null;
  const tripId = String(formData.get("tripId") || "") || null;
  if (!(file instanceof File)) return NextResponse.json({ message: "File is required." }, { status: 400 });
  const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || 10485760);
  if (file.size > maxBytes) return NextResponse.json({ message: "File exceeds the 10 MB limit." }, { status: 400 });
  if (!allowedTypes.includes(file.type)) return NextResponse.json({ message: "Unsupported file type." }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${user.id}/${Date.now()}-${safeName}`;
  const bucket = process.env.DOCUMENT_BUCKET || "document-vault";
  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ message: uploadError.message }, { status: 500 });

  const { data, error } = await supabase
    .from("documents")
    .insert({
      user_id: user.id,
      document_type: documentType,
      file_name: file.name,
      file_path: path,
      mime_type: file.type,
      file_size: file.size,
      expiry_date: expiryDate,
      traveller_id: travellerId,
      trip_id: tripId
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ message: error.message }, { status: 500 });

  await auditLog({ actorId: user.id, action: "document_upload", entityTable: "documents", entityId: data.id });
  if (user.email) {
    await sendJayMailEvent({
      event: "document.uploaded",
      to: user.email,
      variables: {
        documentType,
        documentId: data.id,
      },
      idempotencyKey: jayMailIdempotency.documentUploaded(data.id),
    });
  }
  return NextResponse.json({ id: data.id });
}
