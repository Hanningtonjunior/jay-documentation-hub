import { company } from "@/lib/constants";

export const metadata = { title: "Refund Policy" };

export default function RefundPolicyPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-accent">Refund Policy</h1>
      <div className="mt-8 space-y-5 text-sm leading-7 text-slate-600">
        <p>Consultation and custom travel planning fees compensate time, planning and advisory work. Refund eligibility depends on whether work has started.</p>
        <p>If a paid consultation is cancelled before work begins or before the scheduled session, contact {company.email} to request review.</p>
        <p>Third-party costs such as airline tickets, hotel bookings, insurance, government fees, visa fees and payment processor fees are subject to the refund rules of the relevant provider.</p>
        <p>Visa or immigration outcomes are not guaranteed and non-approval by a third party does not automatically create refund eligibility for advisory or documentation work already performed.</p>
      </div>
    </section>
  );
}
