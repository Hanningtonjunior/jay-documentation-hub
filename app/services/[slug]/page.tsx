import { notFound, redirect } from "next/navigation";
import { ManagedServiceRequestForm } from "@/components/services/ManagedServiceRequestForm";
import { Badge } from "@/components/ui/badge";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";
type Params = { params: Promise<{ slug: string }> };
const directRoutes: Record<string, string> = { flights: "/flights/search", hotels: "/hotels", "visa-assistance": "/visa-assistance", consultations: "/consultation" };

export default async function ServiceDetailPage({ params }: Params) {
  const { slug } = await params; if (directRoutes[slug]) redirect(directRoutes[slug]);
  let service: Record<string, unknown> | null = null;
  try {
    const supabase = createSupabaseAdminClient();
    const current = await supabase.from("services").select("title, summary, description, full_description, pricing, turnaround_time, status").eq("slug", slug).eq("status", "published").maybeSingle();
    if (current.data) service = current.data;
    else {
      const legacy = await supabase.from("services").select("title, description, pricing").eq("slug", slug).eq("is_active", true).maybeSingle();
      service = legacy.data;
    }
  } catch { service = null; }
  if (!service) notFound();
  return <section className="bg-muted px-4 py-14 sm:px-6"><div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.1fr]">
    <div><Badge>Managed service</Badge><h1 className="mt-4 text-4xl font-bold text-accent">{String(service.title)}</h1><p className="mt-4 text-lg text-slate-600">{String(service.summary || service.description)}</p><div className="mt-6 whitespace-pre-line leading-7 text-slate-700">{String(service.full_description || service.description)}</div><dl className="mt-8 space-y-3 rounded-xl border bg-white p-5 text-sm"><div><dt className="font-semibold">Pricing</dt><dd>{String(service.pricing || "Quote after review")}</dd></div><div><dt className="font-semibold">Turnaround</dt><dd>{String(service.turnaround_time || "Confirmed after intake")}</dd></div><div><dt className="font-semibold">How it works</dt><dd>Submit intake → receive scope/terms/quote → approve and pay if applicable → track work and deliverables in your account.</dd></div></dl></div>
    <ManagedServiceRequestForm slug={slug} />
  </div></section>;
}
