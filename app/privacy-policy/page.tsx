import { LegalPolicy } from "@/components/legal-policy";
import { company } from "@/lib/constants";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPolicyPage() {
  return (
    <LegalPolicy title="Privacy Policy">
      <section><h2 className="text-lg font-bold text-accent">Data we collect</h2><p>{company.name} collects account and contact data; traveller identity, passport and trip data; service intake and communications; document metadata and secure files; booking and provider references; subscription, invoice and payment status; consent, security and audit events. Stripe processes card details; the Hub does not store raw card numbers.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Why we use it</h2><p>We use the minimum information needed to authenticate users, answer inquiries, prepare quotes and documents, create approved bookings, deliver services, send transactional notifications, enforce subscriptions, prevent abuse, reconcile payments and meet accounting or legal obligations. Optional marketing requires separate consent.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Processors and international transfers</h2><p>Configured processors may include Supabase for authentication/database/storage, Stripe for payments and subscriptions, Duffel for flight offers/orders, Jay Mail and its delivery providers for email, and consented Google Analytics or Microsoft Clarity. Data may be processed in other countries subject to the processor’s safeguards and the final owner-approved data-processing terms.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Documents, security and retention</h2><p>Uploads are stored in a private bucket, signature-checked and quarantined until malware review marks them clean. Downloads use short-lived signed URLs. A retention-review date is recorded; deletion may be delayed for active services, disputes, fraud prevention, accounting, supplier or legal duties. Backup copies expire under the documented backup lifecycle.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Your choices and rights</h2><p>The account page supports corrections, communication preferences, a JSON data export and a reviewed deletion request. Rights vary by jurisdiction. We verify identity before disclosing or deleting records and explain any lawful retention instead of claiming immediate erasure.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Children and sensitive documents</h2><p>A responsible adult must provide and authorise child traveller information. Upload only documents requested for a defined service; do not upload unrelated medical, financial or identity data.</p></section>
    </LegalPolicy>
  );
}
