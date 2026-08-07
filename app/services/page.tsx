import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { services } from "@/lib/data";

export const metadata = {
  title: "Services"
};

export default function ServicesPage() {
  return (
    <section className="aviation-gradient px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Services"
        title="Detailed travel, visa and document support"
        description="Choose a service and send an inquiry. Pricing can be managed from the admin panel or finalized after review."
      />
      <div className="mx-auto mt-12 grid max-w-7xl gap-6 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <ServiceCard key={service.title} service={service} detailed />
        ))}
      </div>
    </section>
  );
}
