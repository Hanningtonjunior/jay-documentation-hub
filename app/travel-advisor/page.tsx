"use client";

import { BadgeCheck, Gem, Map, PlaneTakeoff } from "lucide-react";
import { Field } from "@/components/field";
import { LeadForm } from "@/components/lead-form";
import { SectionHeading } from "@/components/section-heading";
import { Card, CardContent } from "@/components/ui/card";
import { advisorLeadSchema, type AdvisorLeadInput } from "@/lib/validations";

const defaults: AdvisorLeadInput = {
  name: "",
  email: "",
  phone: "",
  tripType: "",
  destination: "",
  travelDates: "",
  budget: "",
  notes: ""
};

export default function TravelAdvisorPage() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Travel Advisor"
        title="Custom trip planning with Jay Documentation Hub"
        description="Advisor-led planning for itineraries, premium stays, documentation timing and special journeys."
      />
      <div className="mx-auto mt-12 grid max-w-7xl gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="grid gap-4">
          {[
            [PlaneTakeoff, "Trip Planning", "Routes, timing, requirements and travel readiness."],
            [Map, "Custom Itineraries", "Multi-stop plans with practical document checkpoints."],
            [Gem, "Luxury Travel Planning", "Premium stays, airport support and curated experiences."],
            [BadgeCheck, "Consultation Booking", "Escalate complex trips into a paid consultation."]
          ].map(([Icon, title, text]) => (
            <Card key={String(title)}>
              <CardContent className="flex gap-4 p-5">
                <Icon className="h-6 w-6 text-primary" />
                <div>
                  <h2 className="font-semibold text-accent">{String(title)}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{String(text)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <LeadForm schema={advisorLeadSchema} endpoint="/api/travel-advisor" defaults={defaults} submitLabel="Request Advisor Support">
          {(form) => (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Name" {...form.register("name")} error={form.formState.errors.name} />
              <Field label="Email" type="email" {...form.register("email")} error={form.formState.errors.email} />
              <Field label="Phone" {...form.register("phone")} error={form.formState.errors.phone} />
              <Field label="Trip Type" {...form.register("tripType")} error={form.formState.errors.tripType} />
              <Field label="Destination" {...form.register("destination")} error={form.formState.errors.destination} />
              <Field label="Travel Dates" {...form.register("travelDates")} error={form.formState.errors.travelDates} />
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
