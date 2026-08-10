import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminResources } from "@/lib/admin-resources";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

async function countTable(table: string, status?: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return 0;

  try {
    const supabase = createSupabaseAdminClient();

    let query = supabase
      .from(table)
      .select("*", { count: "exact", head: true });

    if (status) {
      query = query.eq("status", status);
    }

    const { count } = await query;
    return count || 0;
  } catch {
    return 0;
  }
}

async function bookingFinancials() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { revenue: 0, supplier: 0, profit: 0 };
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from("flight_bookings")
    .select("customer_amount, supplier_amount, markup_amount")
    .in("status", ["booked", "ticketed"]);
  return (data || []).reduce(
    (totals, row) => ({
      revenue: totals.revenue + Number(row.customer_amount || 0),
      supplier: totals.supplier + Number(row.supplier_amount || 0),
      profit: totals.profit + Number(row.markup_amount || 0),
    }),
    { revenue: 0, supplier: 0, profit: 0 },
  );
}

export default async function AdminDashboardPage() {
  await requireAdmin();
  const leadTables = [
    "flight_requests",
    "visa_requests",
    "consultations",
    "contact_messages"
  ];

  const totalLeads = (
    await Promise.all(leadTables.map((table) => countTable(table)))
  ).reduce((sum, value) => sum + value, 0);

  const newLeads = (
    await Promise.all(leadTables.map((table) => countTable(table, "New")))
  ).reduce((sum, value) => sum + value, 0);

  const activeLeads = (
    await Promise.all(leadTables.map((table) => countTable(table, "Contacted")))
  ).reduce((sum, value) => sum + value, 0);

  const conversions = (
    await Promise.all(leadTables.map((table) => countTable(table, "Converted")))
  ).reduce((sum, value) => sum + value, 0);

  const financials = await bookingFinancials();

  const metrics = [
    ["Total Leads", totalLeads],
    ["New Leads", newLeads],
    ["Active Leads", activeLeads],
    ["Conversions", conversions],
    ["Booking Revenue", `$${financials.revenue.toFixed(2)}`],
    ["Booking Profit", `$${financials.profit.toFixed(2)}`],
    ["Flight Bookings", await countTable("flight_bookings")],
    ["Booking Pending", await countTable("flight_bookings", "payment_received_booking_pending")],
    ["Flight Requests", await countTable("flight_requests")],
    ["Visa Requests", await countTable("visa_requests")],
    ["Consultations", await countTable("consultations")],
    ["Blog Posts", await countTable("blog_posts")]
  ];

  return (
    <section className="bg-muted px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Badge>Protected Admin</Badge>
            <h1 className="mt-4 text-3xl font-bold text-accent">
              Dashboard
            </h1>
            <p className="mt-2 text-slate-600">
              Monitor leads, requests, content and pricing for Jay Documentation Hub.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {metrics.map(([label, value]) => (
            <Card key={String(label)}>
              <CardContent className="p-5">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-bold text-primary">
                  {value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Pipeline Snapshot</CardTitle>
          </CardHeader>

          <CardContent className="grid gap-4 md:grid-cols-4">
            {[
              ["New", newLeads],
              ["Active", activeLeads],
              ["Converted", conversions],
              [
                "Monthly Growth",
                totalLeads
                  ? Math.round((newLeads / totalLeads) * 100)
                  : 0
              ]
            ].map(([label, value]) => (
              <div key={String(label)}>
                <div className="mb-2 flex justify-between text-sm font-medium text-accent">
                  <span>{label}</span>
                  <span>
                    {label === "Monthly Growth"
                      ? `${value}%`
                      : value}
                  </span>
                </div>

                <div className="h-3 rounded-full bg-muted">
                  <div
                    className="h-3 rounded-full bg-primary"
                    style={{
                      width: `${Math.min(Number(value), 100)}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {Object.entries(adminResources).map(([key, resource]) => (
            <Card key={key}>
              <CardHeader>
                <CardTitle>{resource.title}</CardTitle>
              </CardHeader>

              <CardContent>
                <p className="min-h-12 text-sm leading-6 text-slate-600">
                  {resource.description}
                </p>

                <Button asChild size="sm" className="mt-4">
                  <Link href={`/admin/${key}`}>
                    Manage
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
