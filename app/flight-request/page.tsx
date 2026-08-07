"use client";

import { Field } from "@/components/field";
import { LeadForm } from "@/components/lead-form";
import { SectionHeading } from "@/components/section-heading";
import { flightRequestSchema, type FlightRequestInput } from "@/lib/validations";

const defaults: FlightRequestInput = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  departureCity: "",
  destinationCity: "",
  travelDate: "",
  returnDate: "",
  passengers: 1,
  notes: ""
};

export default function FlightRequestPage() {
  return (
    <section className="aviation-gradient px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Flight Request"
        title="Request a flight quote"
        description="Share your route, dates and passenger details. The team will review options and follow up."
      />
      <div className="mx-auto mt-10 max-w-3xl">
        <LeadForm schema={flightRequestSchema} endpoint="/api/flight-request" defaults={defaults} submitLabel="Submit Flight Request">
          {(form) => (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="First Name" {...form.register("firstName")} error={form.formState.errors.firstName} />
              <Field label="Last Name" {...form.register("lastName")} error={form.formState.errors.lastName} />
              <Field label="Email" type="email" {...form.register("email")} error={form.formState.errors.email} />
              <Field label="Phone" {...form.register("phone")} error={form.formState.errors.phone} />
              <Field label="Departure City" {...form.register("departureCity")} error={form.formState.errors.departureCity} />
              <Field label="Destination City" {...form.register("destinationCity")} error={form.formState.errors.destinationCity} />
              <Field label="Travel Date" type="date" {...form.register("travelDate")} error={form.formState.errors.travelDate} />
              <Field label="Return Date" type="date" {...form.register("returnDate")} error={form.formState.errors.returnDate} />
              <Field label="Passengers" type="number" min={1} {...form.register("passengers")} error={form.formState.errors.passengers} />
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
