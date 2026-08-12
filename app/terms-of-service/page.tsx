import { company } from "@/lib/constants";
import { LegalPolicy } from "@/components/legal-policy";

export const metadata = { title: "Terms of Service" };

export default function TermsOfServicePage() {
  return (
    <LegalPolicy title="Terms of Service">
      <section><h2 className="text-lg font-bold text-accent">Services and authority</h2><p>{company.name} provides managed travel support, document preparation, booking coordination and consultations. Unless expressly confirmed in writing, we are not an airline, hotel, insurer, government authority, registrar or law firm. Visa, residency and immigration outcomes are never guaranteed.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Customer responsibilities</h2><p>You must provide accurate names, dates, contact information and valid documents, review all spellings and itinerary details before approval, and respond before stated deadlines. Provider losses caused by inaccurate or late information may not be recoverable.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Flights and third parties</h2><p>Airline, hotel, insurer, transfer and government terms apply in addition to these terms. Fares, availability, baggage, seats, meals, schedules, entry rules and cancellation conditions can change until the provider confirms them. A Stripe payment receipt is not an airline ticket; the Hub shows payment, ticketing and confirmation as separate states.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Prices and service fees</h2><p>Quotes identify the customer total where available. The total may include a disclosed Jay service fee or markup in addition to supplier cost, tax and payment fees. Server-calculated totals control; browser values do not. No provider purchase is claimed until a real provider reference is recorded.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Accounts, subscriptions and acceptable use</h2><p>Keep credentials confidential and do not access another person’s records, upload harmful content, abuse email sending or circumvent limits. Paid features remain available only while the signed subscription status and plan rules allow them. We may suspend unsafe or abusive access while preserving required records.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Changes, cancellation and liability boundaries</h2><p>Request changes through the portal. Eligibility and amounts depend on work completed and provider rules. Nothing here excludes rights or liability that applicable law does not permit us to exclude. Final governing law, entity identity and dispute venue require owner legal review.</p></section>
    </LegalPolicy>
  );
}
