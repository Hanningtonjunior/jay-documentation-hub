"use client";

import { Field } from "@/components/field";
import { LeadForm } from "@/components/lead-form";
import { SectionHeading } from "@/components/section-heading";
import { consultationSchema, type ConsultationInput } from "@/lib/validations";

const defaults: ConsultationInput = {
  name: "",
  email: "",
  phone: "",
  topic: "",
  preferredDate: "",
  notes: ""
};

export default function ConsultationPage() {
  return (
    <section className="aviation-gradient px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Consultation"
        title="Book a travel consultation"
        description="Pay securely through Stripe once configured. The consultation fee is configurable from environment settings and the admin pricing table."
      />
      <div className="mx-auto mt-10 max-w-3xl">
        <LeadForm schema={consultationSchema} endpoint="/api/consultation" defaults={defaults} submitLabel="Submit Consultation Request">
          {(form) => (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Full Name" {...form.register("name")} error={form.formState.errors.name} />
              <Field label="Email" type="email" {...form.register("email")} error={form.formState.errors.email} />
              <Field label="Phone" {...form.register("phone")} error={form.formState.errors.phone} />
              <Field label="Preferred Date" type="date" {...form.register("preferredDate")} error={form.formState.errors.preferredDate} />
              <div className="md:col-span-2">
                <Field label="Consultation Topic" {...form.register("topic")} error={form.formState.errors.topic} />
              </div>
              <div className="md:col-span-2">
                <Field label="Notes" textarea {...form.register("notes")} error={form.formState.errors.notes} />
              </div>
            </div>
          )}
        </LeadForm>
      </div>
    </section>
  );
}
