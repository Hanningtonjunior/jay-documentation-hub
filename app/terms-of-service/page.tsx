import { company } from "@/lib/constants";

export const metadata = { title: "Terms of Service" };

export default function TermsOfServicePage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-accent">Terms of Service</h1>
      <div className="mt-8 space-y-5 text-sm leading-7 text-slate-600">
        <p>{company.name} provides travel support, documentation guidance, booking coordination and consultation services. We do not guarantee visa approval, airline availability, hotel availability or government processing timelines.</p>
        <p>Clients are responsible for providing accurate information, valid documents and timely responses. Incorrect or incomplete information may delay service delivery.</p>
        <p>Payments are processed securely through Stripe. Third-party provider terms may apply to flights, hotels, insurance, payment processing and email delivery.</p>
        <p>Use of this website or portal must be lawful and must not attempt to bypass authentication, access another client’s documents or disrupt service availability.</p>
        <p>These terms are governed by the operating jurisdiction of Jay Documentation Hub and applicable consumer protection laws for the service location.</p>
      </div>
    </section>
  );
}
