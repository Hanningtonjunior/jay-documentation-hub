import { BriefcaseBusiness } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { serviceIcons } from "@/lib/service-icons";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const metadata = { title: "Services" };
export const dynamic = "force-dynamic";

type ServiceRow = { id: string; title: string; slug: string; description: string; pricing: string | null };

async function getServices(): Promise<ServiceRow[]> {
  try {
    const { data, error } = await createSupabaseAdminClient()
      .from("services")
      .select("id, title, slug, description, pricing")
      .eq("is_active", true)
      .order("created_at", { ascending: true });
    return error ? [] : data || [];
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
            pricing: service.pricing || "Request a quote",
            icon: serviceIcons[service.slug as keyof typeof serviceIcons] || BriefcaseBusiness,
          }} />
        ))}
        {!services.length ? <p className="md:col-span-2 lg:col-span-3 rounded-lg border bg-white p-6 text-center text-sm text-slate-600">No services are published yet. Contact the team for assistance.</p> : null}
      </div>
    </section>
  );
}
