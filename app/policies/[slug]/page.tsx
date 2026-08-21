import Link from "next/link";
import { notFound } from "next/navigation";
import { company } from "@/lib/constants";
import { getPolicy, policies } from "@/lib/policies";

export function generateStaticParams() { return policies.map(({ slug }) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const policy = getPolicy((await params).slug);
  return { title: policy?.title || "Policy" };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const policy = getPolicy((await params).slug);
  if (!policy) notFound();
  return <article className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
    <Link href="/policies" className="text-sm font-semibold text-primary hover:underline">← All policies</Link>
    <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>Legal review required before real production:</strong> Market-specific entity, governing-law and mandatory consumer-rights language is pending qualified review.</p>
    <h1 className="mt-8 text-3xl font-bold text-accent">{policy.title}</h1>
    <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-500"><div><dt className="font-semibold">Version</dt><dd>{policy.version}</dd></div><div><dt className="font-semibold">Effective</dt><dd>{policy.effectiveDate}</dd></div><div><dt className="font-semibold">Last updated</dt><dd>{policy.updatedDate}</dd></div></dl>
    <div className="mt-8 rounded-xl bg-slate-50 p-5"><h2 className="font-bold text-accent">Plain-language summary</h2><p className="mt-2 leading-7 text-slate-700">{policy.summary}</p></div>
    <div className="mt-10 space-y-9">{policy.sections.map((section) => <section key={section.heading}><h2 className="text-xl font-bold text-accent">{section.heading}</h2>{section.paragraphs.map((paragraph) => <p key={paragraph} className="mt-3 leading-7 text-slate-600">{paragraph}</p>)}</section>)}</div>
    <section className="mt-10 border-t pt-8"><h2 className="text-xl font-bold text-accent">Questions, support and complaints</h2><p className="mt-3 leading-7 text-slate-600">Contact {company.email} and use a friendly booking or invoice reference. Never send payment-card details or passwords by email.</p></section>
  </article>;
}
