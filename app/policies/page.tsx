import Link from "next/link";
import { policies } from "@/lib/policies";

export const metadata = { title: "Policies and consumer information" };

export default function PoliciesPage() {
  return <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
    <p className="text-sm font-semibold uppercase tracking-wider text-primary">Consumer information centre</p>
    <h1 className="mt-3 text-4xl font-bold text-accent">Policies</h1>
    <p className="mt-4 max-w-3xl text-slate-600">Plain-language summaries and complete operational terms for bookings, payments, documents, privacy and support.</p>
    <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>Legal review required:</strong> These staging policies require qualified review for Kuwait, Uganda and every intended consumer market before real production launch.</p>
    <div className="mt-10 grid gap-5 md:grid-cols-2">{policies.map((policy, index) => <article key={policy.slug} className="rounded-2xl border bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold uppercase text-slate-500">{String(index + 1).padStart(2, "0")} · Version {policy.version}</p>
      <h2 className="mt-2 text-xl font-bold text-accent"><Link className="rounded-sm hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" href={`/policies/${policy.slug}`}>{policy.title}</Link></h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">{policy.summary}</p>
    </article>)}</div>
  </section>;
}
