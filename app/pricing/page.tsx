import type { Metadata } from "next";
import { StartSubscriptionButton } from "@/components/billing/SubscriptionActions";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createSupabaseAdminClient } from "@/lib/supabase";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Plans & Pricing",
  description:
    "Compare Jay Documentation Hub account plans and business email services.",
};

export const dynamic = "force-dynamic";

async function plans() {
  try {
    const { data } = await createSupabaseAdminClient()
      .from("plans")
      .select(
        "code, name, description, price_monthly, price_yearly, currency, features, limits, stripe_price_monthly_id, stripe_price_yearly_id",
      )
      .eq("status", "active")
      .in("audience", ["customer", "managed_domain", "byo_domain"])
      .order("display_order");

    return data || [];
  } catch {
    return [];
  }
}

const businessPlanContent: Record<
  string,
  {
    name: string;
    description: string;
    benefits: string[];
  }
> = {
  byo_domain: {
    name: "Connect Your Existing Domain",
    description:
      "Connect a domain you already own for branded business email powered by Jay Mail.",
    benefits: [
      "Use your existing business domain",
      "DNS verification assistance",
      "Branded Jay Mail sending",
      "Activation after domain verification",
    ],
  },
  managed_domain: {
    name: "Managed Business Email",
    description:
      "Managed domain configuration, branded email setup and ongoing Jay Mail support.",
    benefits: [
      "Managed domain and DNS setup",
      "Branded Jay Mail sending",
      "Configuration and monitoring support",
      "Activation after setup and verification",
    ],
  },
};

export default async function PricingPage() {
  const rows = await plans();

  const hubPlans = rows.filter(
    (plan) => plan.code === "free" || plan.code === "premium_customer",
  );

  const businessEmailPlans = rows.filter(
    (plan) => plan.code === "byo_domain" || plan.code === "managed_domain",
  );

  function subscriptionButtons(plan: (typeof rows)[number]) {
    if (plan.code === "free") {
      return (
        <p className="mt-6 text-sm font-medium">
          Included with every account
        </p>
      );
    }

    return (
      <div className="mt-6 flex flex-wrap gap-2">
        {plan.stripe_price_monthly_id ? (
          <StartSubscriptionButton planCode={plan.code} interval="month" />
        ) : null}

        {plan.stripe_price_yearly_id ? (
          <StartSubscriptionButton planCode={plan.code} interval="year" />
        ) : null}

        {!plan.stripe_price_monthly_id &&
        !plan.stripe_price_yearly_id ? (
          <p className="text-sm text-amber-700">
            Online subscription checkout is not configured for this plan.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <section className="bg-muted px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <Badge>Secure account subscriptions</Badge>

        <h1 className="mt-4 text-4xl font-bold text-accent">
          Plans & pricing
        </h1>

        <p className="mt-3 max-w-3xl text-slate-600">
          Choose a Hub account plan for personal travel services. Business
          email services are available separately for companies and
          professionals who need branded email through Jay Mail.
        </p>
        <p className="mt-3 text-sm text-slate-600">Recurring billing and business email terms are explained in the <Link href="/policies/subscriptions-business-email" className="font-semibold text-primary underline">Subscription and Business Email Services Policy</Link>.</p>

        <div className="mt-10">
          <h2 className="text-2xl font-bold text-accent">Hub plans</h2>

          <p className="mt-2 max-w-3xl text-slate-600">
            For travellers using document storage, bookings, service requests
            and account tools.
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {hubPlans.map((plan) => {
              const limits =
                plan.limits && typeof plan.limits === "object"
                  ? (plan.limits as Record<string, unknown>)
                  : {};

              const features =
                plan.features && typeof plan.features === "object"
                  ? (plan.features as Record<string, unknown>)
                  : {};

              return (
                <Card key={plan.code}>
                  <CardHeader>
                    <CardTitle>{plan.name}</CardTitle>
                    <p className="text-sm text-slate-600">
                      {plan.description}
                    </p>
                  </CardHeader>

                  <CardContent>
                    <p className="text-2xl font-bold">
                      {plan.price_monthly == null
                        ? "Owner configured"
                        : `${plan.currency} ${Number(
                            plan.price_monthly,
                          ).toFixed(2)}/month`}
                    </p>

                    <ul className="mt-5 space-y-2 text-sm text-slate-600">
                      <li>
                        Saved travellers:{" "}
                        {String(limits.saved_travellers ?? "Unlimited")}
                      </li>
                      <li>
                        Storage:{" "}
                        {limits.document_storage_bytes
                          ? `${Math.round(
                              Number(limits.document_storage_bytes) / 1048576,
                            )} MB`
                          : "Unlimited"}
                      </li>
                      <li>
                        Priority handling:{" "}
                        {features.priority_support
                          ? "Included"
                          : "Standard queue"}
                      </li>
                      <li>
                        Exports:{" "}
                        {features.exports ? "Included" : "Not included"}
                      </li>
                    </ul>

                    {subscriptionButtons(plan)}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        <div className="mt-16">
          <Badge>Powered by Jay Mail</Badge>

          <h2 className="mt-4 text-2xl font-bold text-accent">
            Business email services
          </h2>

          <p className="mt-2 max-w-3xl text-slate-600">
            These services are optional and are not required for normal Hub
            accounts, travel bookings or document storage.
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {businessEmailPlans.map((plan) => {
              const content = businessPlanContent[plan.code];

              return (
                <Card key={plan.code}>
                  <CardHeader>
                    <CardTitle>{content.name}</CardTitle>
                    <p className="text-sm text-slate-600">
                      {content.description}
                    </p>
                  </CardHeader>

                  <CardContent>
                    <p className="text-2xl font-bold">
                      {`${plan.currency} ${Number(
                        plan.price_monthly,
                      ).toFixed(2)}/month`}
                    </p>

                    <ul className="mt-5 space-y-2 text-sm text-slate-600">
                      {content.benefits.map((benefit) => (
                        <li key={benefit}>✓ {benefit}</li>
                      ))}
                    </ul>

                    {subscriptionButtons(plan)}

                    <p className="mt-4 text-xs text-slate-500">
                      Payment starts a managed setup request. Domain ownership,
                      DNS records and sending authorization must be verified
                      before activation. Domain registration or renewal charges
                      may be billed separately.
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {!rows.length ? (
          <p className="mt-10 rounded-lg border bg-white p-6">
            Plan configuration is not available yet. No premium access has
            been granted.
          </p>
        ) : null}
      </div>
    </section>
  );
}
