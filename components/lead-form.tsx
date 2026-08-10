"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { DefaultValues, FieldValues, Path, useForm, UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";

type FormConfig<T extends FieldValues> = {
  schema: z.ZodType<T>;
  endpoint: string;
  defaults: T;
  submitLabel: string;
  children: (form: UseFormReturn<T>) => React.ReactNode;
};

export function LeadForm<T extends FieldValues>({ schema, endpoint, defaults, submitLabel, children }: FormConfig<T>) {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: defaults as DefaultValues<T>
  });

  async function onSubmit(values: T) {
    setLoading(true);
    setStatus(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      const result = await response.json().catch(() => ({})) as { message?: string; url?: string };

      if (!response.ok) {
        setStatus(result.message || "Something went wrong. Please try again.");
        return;
      }

      if (result.url) {
        trackEvent("consultation_booking_started", { endpoint });
        window.location.assign(result.url);
        return;
      }

      form.reset(defaults);
      trackEvent("form_submission", { endpoint });
      setStatus(result.message || "Submitted successfully.");
    } catch {
      setStatus("Unable to submit right now. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5 rounded-lg border bg-white p-6 shadow-soft">
      {children(form)}
      <Button type="submit" size="lg" disabled={loading}>
        {loading ? "Submitting..." : submitLabel}
      </Button>
      {status ? <p role="status" aria-live="polite" className="text-sm font-medium text-primary">{status}</p> : null}
    </form>
  );
}

export type FieldPath<T extends FieldValues> = Path<T>;
