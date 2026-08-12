import { DocumentVaultClient } from "@/components/portal/document-vault-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

async function getRows(table: string, userId: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return [];
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase.from(table).select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(5);
  return data || [];
}

export default async function PortalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/portal/login");
  const [flights, visas, consultations, hotels, advisorLeads, invoices, trips, visaApplications, insurance, flightBookings, serviceRequests, subscriptions, notifications] = await Promise.all([
    getRows("flight_requests", user.id),
    getRows("visa_requests", user.id),
    getRows("consultations", user.id),
    getRows("hotel_requests", user.id),
    getRows("advisor_leads", user.id),
    getRows("invoices", user.id),
    getRows("trips", user.id),
    getRows("visa_applications", user.id),
    getRows("insurance_requests", user.id),
    getRows("flight_bookings", user.id),
    getRows("service_requests", user.id),
    getRows("subscriptions", user.id),
    getRows("notifications", user.id),
  ]);

  const requestGroups = [
    ["My Trips", trips],
    ["Visa Applications", visaApplications],
    ["Insurance Assistance", insurance],
    ["Flight Requests", flights],
    ["Visa Requests", visas],
    ["Consultations", consultations],
    ["Hotel Requests", hotels],
    ["Advisor Requests", advisorLeads]
    , ["Managed Services", serviceRequests]
  ];

  return (
    <section className="bg-muted px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Badge>Client Portal</Badge>
        <h1 className="mt-4 text-3xl font-bold text-accent">Welcome, {user.email}</h1>
        <p className="mt-2 text-slate-600">Track requests, invoices, billing, notifications and secure documents.</p>
        <div className="mt-5 flex flex-wrap gap-3"><Button asChild><Link href="/start-my-trip">Start My Trip</Link></Button><Button asChild variant="outline"><Link href="/portal/billing">Billing & Plan</Link></Button><Button asChild variant="outline"><Link href="/services">Request a Service</Link></Button><Button asChild variant="outline"><Link href="/portal/account">Account & Privacy</Link></Button></div>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Flight Bookings</CardTitle>
              <Button asChild size="sm" variant="outline"><Link href="/portal/bookings">View all</Link></Button>
            </CardHeader>
            <CardContent>
              {flightBookings.length ? flightBookings.map((booking: Record<string, unknown>) => (
                <Link key={String(booking.id)} href={`/portal/bookings/${String(booking.id)}`} className="block border-b py-3 last:border-b-0 hover:text-primary">
                  <p className="font-medium text-accent">
                    {[booking.origin, booking.destination].filter(Boolean).map(String).join(" → ") || String(booking.airline || "Flight booking")}
                  </p>
                  <p className="text-sm text-slate-600">
                    {String(booking.status || "Pending").replaceAll("_", " ")}
                    {booking.booking_reference ? ` · ${String(booking.booking_reference)}` : ""}
                  </p>
                </Link>
              )) : <p className="text-sm text-slate-600">No flight bookings yet.</p>}
            </CardContent>
          </Card>
          <Card><CardHeader><CardTitle>Subscription</CardTitle></CardHeader><CardContent>{subscriptions.length ? subscriptions.map((subscription: Record<string, unknown>) => <div key={String(subscription.id)}><p className="font-medium">{String(subscription.status).replaceAll("_", " ")}</p><p className="text-sm text-slate-600">{subscription.current_period_end ? `Period ends ${new Date(String(subscription.current_period_end)).toLocaleDateString()}` : "Plan access is managed by your account role."}</p></div>) : <p className="text-sm text-slate-600">Free plan · <Link className="text-primary underline" href="/pricing">Compare upgrades</Link></p>}</CardContent></Card>
          <Card><CardHeader><CardTitle>Notifications</CardTitle></CardHeader><CardContent>{notifications.length ? notifications.map((notification: Record<string, unknown>) => <div key={String(notification.id)} className="border-b py-3 last:border-0"><p className="font-medium">{String(notification.title)}</p><p className="text-sm text-slate-600">{String(notification.message)}</p></div>) : <p className="text-sm text-slate-600">No notifications yet.</p>}</CardContent></Card>
          {requestGroups.map(([title, rows]) => (
            <Card key={String(title)}>
              <CardHeader>
                <CardTitle>{String(title)}</CardTitle>
              </CardHeader>
              <CardContent>
                {(rows as Record<string, unknown>[]).length ? (rows as Record<string, unknown>[]).map((row) => (
                  <div key={String(row.id)} className="border-b py-3 last:border-b-0">
                    <p className="font-medium text-accent">{String(row.status || row.payment_status || "Submitted")}</p>
                    <p className="text-sm text-slate-600">{String(row.created_at || "")}</p>
                  </div>
                )) : <p className="text-sm text-slate-600">No records yet.</p>}
              </CardContent>
            </Card>
          ))}
          <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              {invoices.length ? invoices.map((invoice: Record<string, unknown>) => (
                <div key={String(invoice.id)} className="border-b py-3 last:border-b-0">
                  <p className="font-medium text-accent">{String(invoice.description)} · {String(invoice.status)}</p>
                  <p className="text-sm text-slate-600">{String(invoice.currency).toUpperCase()} {String(invoice.amount)}</p>
                </div>
              )) : <p className="text-sm text-slate-600">No invoices yet.</p>}
            </CardContent>
          </Card>
        </div>
        <div className="mt-8">
          <h2 className="mb-4 text-2xl font-bold text-accent">Document Vault</h2>
          <DocumentVaultClient />
        </div>
      </div>
    </section>
  );
}
