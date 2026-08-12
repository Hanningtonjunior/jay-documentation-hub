import Link from "next/link";
import { BriefcaseBusiness } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { serviceIcons } from "@/lib/service-icons";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Services" };
export const dynamic = "force-dynamic";

type ServiceRow = {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  description: string;
  pricing: string | null;
  price_mode?: string | null;
  starting_price?: number | null;
  currency?: string | null;
  turnaround_time?: string | null;
  cta_label?: string | null;
  cta_href?: string | null;
};

function publicPrice(service: ServiceRow) {
  if (service.starting_price != null && service.currency) {
    const amount = new Intl.NumberFormat("en", {
      style: "currency",
      currency: service.currency,
      maximumFractionDigits: 2,
    }).format(Number(service.starting_price));
    return service.price_mode === "starting_at" ? `From ${amount}` : amount;
  }
  if (service.price_mode === "free") return "Free";
  return service.pricing || "Request a quote";
}

async function getServices(): Promise<ServiceRow[]> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("services")
      .select("id, title, slug, summary, description, pricing, price_mode, starting_price, currency, turnaround_time, cta_label, cta_href")
      .eq("status", "published")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (!error) return data || [];

    // Rolling-deploy compatibility while the service CMS migration is being applied.
    const fallback = await supabase
      .from("services")
      .select("id, title, slug, description, pricing")
      .eq("is_active", true)
      .order("created_at", { ascending: true });
    return fallback.error ? [] : fallback.data || [];
  } catch {
    return [];
  }
}

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <section className="aviation-gradient px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Services"
        title="Detailed travel, visa and document support"
        description="Choose an available service and send an inquiry. Final pricing is confirmed after review unless shown."
      />
      <div className="mx-auto mt-12 grid max-w-7xl gap-6 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <ServiceCard key={service.id} detailed service={{
            ...service,
            description: service.summary || service.description,
            pricing: publicPrice(service),
            turnaround: service.turnaround_time,
            ctaHref: service.cta_href || `/services/${service.slug}`,
            ctaLabel: service.cta_label || "Request service",
            icon: serviceIcons[service.slug as keyof typeof serviceIcons] || BriefcaseBusiness,
          }} />
        ))}
        {!services.length ? (
          <div className="rounded-lg border bg-white p-6 text-center md:col-span-2 lg:col-span-3">
            <p className="text-sm text-slate-600">No services are currently published. The team can still review a general inquiry.</p>
            <Button asChild size="sm" className="mt-4"><Link href="/contact">Contact the team</Link></Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
