import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("flight_bookings")
      .select("booking_reference, customer_amount, currency, payment_status, customer_price_snapshot, invoices!inner(invoice_number, description, invoice_status, issued_at)")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error || !data) return NextResponse.json({ message: "Invoice not found." }, { status: 404 });

    const invoice = data.invoices as unknown as { invoice_number?: string; description?: string; invoice_status?: string; issued_at?: string };
    if (invoice.invoice_status !== "issued") {
      return NextResponse.json({ message: "The invoice will be available after the booking is confirmed." }, { status: 409 });
    }
    const customerSnapshot = data.customer_price_snapshot as { disclosure?: string; selectedExtras?: Array<{ type?: string; totalAmount?: string }> } | null;
    const lines = [
      "JAY Documentation Hub — Invoice",
      `Invoice number: ${invoice.invoice_number || "Pending"}`,
      `Issued: ${invoice.issued_at || "Pending"}`,
      `Description: ${invoice.description || "Flight booking"}`,
      `Booking reference: ${data.booking_reference || "Pending"}`,
      `Payment status: ${String(data.payment_status).replaceAll("_", " ")}`,
      `Final customer total: ${String(data.currency).toUpperCase()} ${Number(data.customer_amount).toFixed(2)}`,
      customerSnapshot?.disclosure || "The final price includes applicable taxes, supplier charges and Jay Documentation Hub service fees.",
      "",
      "Selected extras:",
      ...(customerSnapshot?.selectedExtras?.length
        ? customerSnapshot.selectedExtras.map((extra) => `- ${(extra.type || "Airline service").replaceAll("_", " ")}: ${data.currency} ${extra.totalAmount || "Included"}`)
        : ["- None"]),
    ].join("\r\n");
    const filename = `jay-invoice-${invoice.invoice_number || "pending"}.txt`.replace(/[^A-Za-z0-9._-]/g, "-");
    return new NextResponse(lines, { headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
    } });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    return NextResponse.json({ message: unauthorized ? "Authentication required." : "Unable to download invoice." }, { status: unauthorized ? 401 : 500 });
  }
}
