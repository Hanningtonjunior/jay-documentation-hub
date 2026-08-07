"use client";

import { Field } from "@/components/field";
import { LeadForm } from "@/components/lead-form";
import { SectionHeading } from "@/components/section-heading";
import { visaRequestSchema, type VisaRequestInput } from "@/lib/validations";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const defaults: VisaRequestInput = {
  nationality: "",
  destinationCountry: "",
  purposeOfTravel: "",
  travelDate: "",
  email: "",
  phone: "",
  notes: ""
};

export default function VisaAssistancePage() {
  return (
    <section className="aviation-gradient px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Visa Assistance"
        title="Start your visa support request"
        description="Tell us your nationality, destination and purpose of travel so we can guide your documentation process."
      />
      <div className="mx-auto mt-6 max-w-3xl"><Button asChild><Link href="/start-my-trip">Start My Trip</Link></Button><p className="mt-3 text-sm text-slate-600">Already have an account? Start a saved visa, insurance and document workflow.</p></div>
      <div className="mx-auto mt-10 max-w-3xl">
        <LeadForm schema={visaRequestSchema} endpoint="/api/visa-request" defaults={defaults} submitLabel="Submit Visa Request">
          {(form) => (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Nationality" {...form.register("nationality")} error={form.formState.errors.nationality} />
              <Field label="Destination Country" {...form.register("destinationCountry")} error={form.formState.errors.destinationCountry} />
              <Field label="Purpose of Travel" {...form.register("purposeOfTravel")} error={form.formState.errors.purposeOfTravel} />
              <Field label="Travel Date" type="date" {...form.register("travelDate")} error={form.formState.errors.travelDate} />
              <Field label="Email" type="email" {...form.register("email")} error={form.formState.errors.email} />
              <Field label="Phone" {...form.register("phone")} error={form.formState.errors.phone} />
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
