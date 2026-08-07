import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { message: "No file uploaded" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();

    const fileName =
      `${Date.now()}-${file.name}`;

    const { error } = await supabase.storage
      .from("website-media")
      .upload(fileName, file);

    if (error) {
      return NextResponse.json(
        { message: error.message },
        { status: 500 }
      );
    }

    const { data } = supabase.storage
      .from("website-media")
      .getPublicUrl(fileName);

    return NextResponse.json({
      url: data.publicUrl
    });
  } catch (error) {
    return NextResponse.json(
      { message: "Upload failed" },
      { status: 500 }
    );
  }
}