import { NextRequest, NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth";
import { enforceDocumentStorageLimit, EntitlementError } from "@/lib/entitlements";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { auditLog } from "@/lib/logging";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { scanDocumentForMalware } from "@/lib/malware-scanner";
import { normalizeOptionalAssociationId } from "@/lib/document-associations";
import { siteUrl } from "@/lib/utils";

const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const allowedDocumentTypes = new Set(["Passport", "Passport Photo", "Civil ID / Residence Permit", "National ID", "Bank Statement", "Employment Letter", "Salary Certificate", "Travel Insurance Certificate", "Flight Itinerary", "Hotel Reservation", "Invitation Letter", "Sponsor Documents", "Birth Certificate", "Marriage Certificate", "Previous Visa", "Other"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET() {
  const user = await requireActiveUser();
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, document_type, file_name, file_size, expiry_date, verification_status, malware_scan_status, retention_until, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ message: "Unable to load documents." }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  const user = await requireActiveUser();
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`document-upload:${ip}:${user.id}`).ok) return NextResponse.json({ message: "Too many requests." }, { status: 429 });
  const formData = await request.formData();
  const file = formData.get("file");
  const documentType = String(formData.get("documentType") || "Other");
  const expiryDate = String(formData.get("expiryDate") || "") || null;
  const travellerId = normalizeOptionalAssociationId(formData.get("travellerId"));
  const tripId = normalizeOptionalAssociationId(formData.get("tripId"));
  if (!(file instanceof File)) return NextResponse.json({ message: "File is required." }, { status: 400 });
  const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || 10485760);
  if (file.size <= 0 || file.size > maxBytes) return NextResponse.json({ message: `File must be between 1 byte and ${Math.ceil(maxBytes / 1048576)} MB.` }, { status: 400 });
  if (!allowedTypes.includes(file.type)) return NextResponse.json({ message: "Unsupported file type." }, { status: 400 });
  const signature = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const matchesSignature = file.type === "application/pdf"
    ? signature[0] === 0x25 && signature[1] === 0x50 && signature[2] === 0x44 && signature[3] === 0x46
    : file.type === "image/jpeg"
      ? signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff
      : file.type === "image/png"
        ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => signature[index] === byte)
        : file.type === "image/webp"
          ? new TextDecoder().decode(signature.slice(0, 4)) === "RIFF" && new TextDecoder().decode(signature.slice(8, 12)) === "WEBP"
          : false;
  if (!matchesSignature) return NextResponse.json({ message: "The file content does not match its declared type." }, { status: 400 });
  if (!allowedDocumentTypes.has(documentType)) return NextResponse.json({ message: "Unsupported document type." }, { status: 400 });
  try {
    await enforceDocumentStorageLimit(user.id, file.size);
  } catch (error) {
    if (error instanceof EntitlementError) {
      return NextResponse.json({ message: error.message, code: error.code }, { status: error.status });
    }
    throw error;
  }
  if (expiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return NextResponse.json({ message: "Invalid expiry date." }, { status: 400 });
  if (travellerId && !uuidPattern.test(travellerId)) return NextResponse.json({ message: "Select a valid traveller, or upload without linking to a traveller." }, { status: 400 });
  if (tripId && !uuidPattern.test(tripId)) return NextResponse.json({ message: "Select a valid trip, or upload without linking to a trip." }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  for (const [table, id] of [["travellers", travellerId], ["trips", tripId]] as const) {
    if (!id) continue;
    const { data: owned, error: ownershipError } = await supabase.from(table).select("id").eq("id", id).eq("user_id", user.id).maybeSingle();
    if (ownershipError || !owned) return NextResponse.json({ message: "This association is no longer available. Choose another, or upload without linking it." }, { status: 404 });
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-120) || "upload";
  const path = `${user.id}/${Date.now()}-${safeName}`;
  const bucket = process.env.DOCUMENT_BUCKET || "document-vault";
  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ message: "Document upload failed." }, { status: 500 });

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
      , malware_scan_status: "pending",
      retention_until: new Date(Date.now() + 365 * 86_400_000).toISOString().slice(0, 10)
    })
    .select("id")
    .single();
  if (error) {
    await supabase.storage.from(bucket).remove([path]);
    return NextResponse.json({ message: "Document record could not be saved." }, { status: 500 });
  }

  const scanResult = await scanDocumentForMalware(file);

  const { error: scanUpdateError } = await supabase
    .from("documents")
    .update({ malware_scan_status: scanResult.status })
    .eq("id", data.id)
    .eq("user_id", user.id);

  const finalScanStatus = scanUpdateError
    ? "pending"
    : scanResult.status;

  await auditLog({ actorId: user.id, action: "document_upload", entityTable: "documents", entityId: data.id });
  if (user.email) {
    await sendJayMailEvent({
      event: "document.uploaded",
      to: user.email,
      variables: {
        documentType,
        documentId: "Available in your secure document vault",
        documentUrl: siteUrl("/portal"),
      },
      idempotencyKey: jayMailIdempotency.documentUploaded(data.id),
    });
  }
    return NextResponse.json({
    id: data.id,
    scanStatus: finalScanStatus,
  });
}
