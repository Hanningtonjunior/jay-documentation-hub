import { redirect } from "next/navigation";
import { BillingPortalButton } from "@/components/billing/SubscriptionActions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { getEntitlementSnapshot } from "@/lib/entitlements";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const user = await getCurrentUser(); if (!user) redirect("/portal/login?next=/portal/billing");
  const snapshot = await getEntitlementSnapshot(user.id);
  const supabase = createSupabaseAdminClient();
  const [{ data: invoices }, { data: documents }, { count: travellers }] = await Promise.all([
    supabase.from("invoices").select("id, invoice_number, description, amount, currency, status, refunded_amount, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(25),
    supabase.from("documents").select("file_size").eq("user_id", user.id).is("deleted_at", null),
    supabase.from("travellers").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const usedBytes = (documents || []).reduce((sum, row) => sum + Number(row.file_size || 0), 0);
  return <section className="bg-muted px-4 py-12"><div className="mx-auto max-w-5xl">
    <Badge>Billing</Badge><h1 className="mt-4 text-3xl font-bold">{snapshot.planName}</h1>
    <p className="mt-2 text-slate-600">Status: {snapshot.subscriptionStatus.replaceAll("_", " ")}{snapshot.currentPeriodEnd ? ` · Current period ends ${new Date(snapshot.currentPeriodEnd).toLocaleDateString()}` : ""}{snapshot.cancelAtPeriodEnd ? " · Cancels at period end" : ""}</p>
    <div className="mt-8 grid gap-5 md:grid-cols-2"><Card><CardHeader><CardTitle>Usage & limits</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
      <p>Saved travellers: {travellers || 0} / {snapshot.limits.saved_travellers ?? "Unlimited"}</p>
      <p>Document storage: {(usedBytes / 1048576).toFixed(1)} MB / {snapshot.limits.document_storage_bytes ? `${(snapshot.limits.document_storage_bytes / 1048576).toFixed(0)} MB` : "Unlimited"}</p>
    </CardContent></Card><Card><CardHeader><CardTitle>Subscription management</CardTitle></CardHeader><CardContent>
      {snapshot.subscriptionId ? <BillingPortalButton /> : <p className="text-sm text-slate-600">This account has no paid Stripe subscription. <a className="text-primary underline" href="/pricing">Compare plans</a>.</p>}
    </CardContent></Card></div>
    <Card className="mt-6"><CardHeader><CardTitle>Invoices & refunds</CardTitle></CardHeader><CardContent>
      {invoices?.length ? <div className="divide-y">{invoices.map((invoice) => <div key={invoice.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm"><span>{invoice.invoice_number || "Pending number"} · {invoice.description}</span><span>{String(invoice.currency).toUpperCase()} {Number(invoice.amount).toFixed(2)} · {invoice.status}{Number(invoice.refunded_amount) ? ` · refunded ${Number(invoice.refunded_amount).toFixed(2)}` : ""}</span></div>)}</div> : <p className="text-sm text-slate-600">No invoices yet.</p>}
    </CardContent></Card>
  </div></section>;
}
