"use client";

import { Field } from "@/components/field";
import { LeadForm } from "@/components/lead-form";
import { SectionHeading } from "@/components/section-heading";
import { hotelRequestSchema, type HotelRequestInput } from "@/lib/validations";

const defaults: HotelRequestInput = {
  name: "",
  email: "",
  phone: "",
  destination: "",
  checkIn: "",
  checkOut: "",
  guests: 1,
  budget: "",
  notes: ""
};

export default function HotelsPage() {
  return (
    <section className="aviation-gradient px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Hotels"
        title="Request hotel recommendations"
        description="Tell us where you are going, your dates, guests and budget. Admins can respond with curated recommendations."
      />
      <div className="mx-auto mt-10 max-w-3xl">
        <LeadForm schema={hotelRequestSchema} endpoint="/api/hotels" defaults={defaults} submitLabel="Submit Hotel Inquiry">
          {(form) => (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Name" {...form.register("name")} error={form.formState.errors.name} />
              <Field label="Email" type="email" {...form.register("email")} error={form.formState.errors.email} />
              <Field label="Phone" {...form.register("phone")} error={form.formState.errors.phone} />
              <Field label="Destination" {...form.register("destination")} error={form.formState.errors.destination} />
              <Field label="Check-in" type="date" {...form.register("checkIn")} error={form.formState.errors.checkIn} />
              <Field label="Check-out" type="date" {...form.register("checkOut")} error={form.formState.errors.checkOut} />
              <Field label="Guests" type="number" min={1} {...form.register("guests")} error={form.formState.errors.guests} />
              <Field label="Budget" {...form.register("budget")} error={form.formState.errors.budget} />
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
