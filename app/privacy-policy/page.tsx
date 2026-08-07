import { company } from "@/lib/constants";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPolicyPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-accent">Privacy Policy</h1>
      <div className="mt-8 space-y-5 text-sm leading-7 text-slate-600">
        <p>{company.name} collects contact, travel, document and payment information needed to provide travel documentation, flight, visa, hotel, consultation and advisory services.</p>
        <p>We use this information to respond to inquiries, process bookings, manage client documents, send transactional emails, process payments and maintain service records.</p>
        <p>Documents uploaded to the portal are stored in a private Supabase Storage bucket and accessed through time-limited signed URLs. Administrative access is limited to authorized staff.</p>
        <p>We use trusted service providers including Supabase, Stripe, Resend, Duffel, Google Analytics and Microsoft Clarity where configured.</p>
        <p>Clients may request access, correction or deletion of personal information by contacting {company.email}. Some records may be retained where required for legal, accounting, fraud prevention or service history purposes.</p>
      </div>
    </section>
  );
}
