"use client";

import { Mail, MapPin, MessageCircle } from "lucide-react";
import { Field } from "@/components/field";
import { LeadForm } from "@/components/lead-form";
import { Card, CardContent } from "@/components/ui/card";
import { SectionHeading } from "@/components/section-heading";
import { company } from "@/lib/constants";
import { contactSchema, type ContactInput } from "@/lib/validations";

const defaults: ContactInput = {
  name: "",
  email: "",
  phone: "",
  message: ""
};

export default function ContactPage() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading eyebrow="Contact" title="Talk to Jay Documentation Hub" />
      <div className="mx-auto mt-10 grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="grid gap-4">
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <Mail className="h-5 w-5 text-primary" />
              <a href={`mailto:${company.email}`} className="font-medium text-accent">{company.email}</a>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-5">
              <MessageCircle className="h-5 w-5 text-primary" />
              <a href={`https://wa.me/${company.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="font-medium text-accent">WhatsApp: {company.whatsapp}</a>
            </CardContent>
          </Card>
          <div className="flex min-h-40 items-center justify-center rounded-lg border bg-muted p-8 text-center text-slate-600">
            <div>
              <MapPin className="mx-auto mb-3 h-7 w-7 text-primary" />
              Remote support for {company.markets.join(", ")}
            </div>
          </div>
        </div>
        <LeadForm schema={contactSchema} endpoint="/api/contact" defaults={defaults} submitLabel="Send Message">
          {(form) => (
            <div className="grid gap-5">
              <Field label="Name" {...form.register("name")} error={form.formState.errors.name} />
              <Field label="Email" type="email" {...form.register("email")} error={form.formState.errors.email} />
              <Field label="Phone" {...form.register("phone")} error={form.formState.errors.phone} />
              <Field label="Message" textarea {...form.register("message")} error={form.formState.errors.message} />
            </div>
          )}
        </LeadForm>
      </div>
    </section>
  );
}
