import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    const admin = await requireAdmin();
    if (!rateLimit(`admin-media-upload:${admin.id}`).ok) {
      return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return NextResponse.json({ message: "An image file is required." }, { status: 400 });
    const maxBytes = Math.min(Number(process.env.MAX_UPLOAD_BYTES || 10_485_760), 10_485_760);
    if (!allowedTypes.has(file.type)) return NextResponse.json({ message: "Only JPEG, PNG, and WebP images are supported." }, { status: 400 });
    if (file.size <= 0 || file.size > maxBytes) return NextResponse.json({ message: "Image exceeds the upload limit." }, { status: 400 });

    const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "-").slice(-120) || "upload";
    const fileName = `${crypto.randomUUID()}-${safeName}`;
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.storage
      .from("website-media")
      .upload(fileName, file, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ message: "Upload failed." }, { status: 500 });

    const { data } = supabase.storage.from("website-media").getPublicUrl(fileName);
    return NextResponse.json({ url: data.publicUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    return NextResponse.json({ message: status === 500 ? "Upload failed." : message }, { status });
  }
}
