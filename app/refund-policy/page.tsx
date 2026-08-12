import { LegalPolicy } from "@/components/legal-policy";

export const metadata = { title: "Refund Policy" };

export default function RefundPolicyPage() {
  return (
    <LegalPolicy title="Refund & Cancellation Policy">
      <section><h2 className="text-lg font-bold text-accent">How to request review</h2><p>Use the booking or service page to submit the reason before the relevant deadline. The request is recorded separately from provider cancellation: submission does not guarantee approval, stop a booking automatically or establish a refund amount.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Airline and supplier amounts</h2><p>Airline tickets, seats, baggage, hotels, insurance, transfers, government and registrar charges follow the applicable provider rules. Used, partially used, promotional or restricted fares may be non-refundable. Provider penalties, currency differences and non-returned processing fees are deducted where lawful and disclosed.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Jay service fees</h2><p>Consultation, writing, translation, review and coordination fees compensate work performed. The refundable portion depends on accepted scope, work already completed, purchased third-party items and applicable consumer rights. Visa or immigration refusal does not by itself refund completed support work.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Processing and records</h2><p>Approved refunds return through the appropriate recorded method unless law or provider rules require otherwise. The portal distinguishes requested, partial and full refunds, and invoices are adjusted rather than overwritten. Processing time depends on Stripe, banks and suppliers.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Subscriptions</h2><p>Plan cancellation and billing changes are managed through the Stripe customer portal when configured. Cancellation at period end does not normally refund elapsed access. Immediate cancellation, proration and statutory cooling-off rights depend on plan configuration and applicable law.</p></section>
    </LegalPolicy>
  );
}
