import type { Metadata } from "next";
import { StartSubscriptionButton } from "@/components/billing/SubscriptionActions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const metadata: Metadata = { title: "Plans & Pricing", description: "Compare Jay Documentation Hub account plans and enforced service limits." };
export const dynamic = "force-dynamic";

async function plans() {
  try {
    const { data } = await createSupabaseAdminClient().from("plans")
      .select("code, name, description, price_monthly, price_yearly, currency, features, limits, stripe_price_monthly_id, stripe_price_yearly_id")
      .eq("status", "active").in("audience", ["customer", "managed_domain", "byo_domain"]).order("display_order");
    return data || [];
  } catch { return []; }
}

export default async function PricingPage() {
  const rows = await plans();
  return <section className="bg-muted px-4 py-16 sm:px-6"><div className="mx-auto max-w-7xl">
    <Badge>Server-enforced entitlements</Badge><h1 className="mt-4 text-4xl font-bold text-accent">Plans & pricing</h1>
    <p className="mt-3 max-w-3xl text-slate-600">Paid access begins only after a signed Stripe subscription event is recorded. Domain provisioning is a separate managed workflow and is never implied by payment alone.</p>
    <div className="mt-10 grid gap-6 lg:grid-cols-4">{rows.map((plan) => {
      const limits = plan.limits && typeof plan.limits === "object" ? plan.limits as Record<string, unknown> : {};
      const features = plan.features && typeof plan.features === "object" ? plan.features as Record<string, unknown> : {};
      return <Card key={plan.code}><CardHeader><CardTitle>{plan.name}</CardTitle><p className="text-sm text-slate-600">{plan.description}</p></CardHeader><CardContent>
        <p className="text-2xl font-bold">{plan.price_monthly == null ? "Owner configured" : `${plan.currency} ${Number(plan.price_monthly).toFixed(2)}/month`}</p>
        <ul className="mt-5 space-y-2 text-sm text-slate-600">
          <li>Saved travellers: {String(limits.saved_travellers ?? "Unlimited")}</li>
          <li>Storage: {limits.document_storage_bytes ? `${Math.round(Number(limits.document_storage_bytes) / 1048576)} MB` : "Unlimited"}</li>
          <li>Priority handling: {features.priority_support ? "Included" : "Standard queue"}</li>
          <li>Exports: {features.exports ? "Included" : "Not included"}</li>
        </ul>
        {plan.code === "free" ? <p className="mt-6 text-sm font-medium">Included with every account</p> : <div className="mt-6 flex flex-wrap gap-2">
          {plan.stripe_price_monthly_id ? <StartSubscriptionButton planCode={plan.code} interval="month" /> : null}
          {plan.stripe_price_yearly_id ? <StartSubscriptionButton planCode={plan.code} interval="year" /> : null}
          {!plan.stripe_price_monthly_id && !plan.stripe_price_yearly_id ? <p className="text-sm text-amber-700">Online subscription checkout is not configured for this plan.</p> : null}
        </div>}
      </CardContent></Card>;
    })}</div>
    {!rows.length ? <p className="mt-10 rounded-lg border bg-white p-6">Plan configuration is not available yet. No premium access has been granted.</p> : null}
  </div></section>;
}
