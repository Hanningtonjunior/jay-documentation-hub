export type PolicySection = { heading: string; paragraphs: string[] };
export type PolicyDefinition = {
  slug: string;
  title: string;
  version: string;
  effectiveDate: string;
  updatedDate: string;
  summary: string;
  sections: PolicySection[];
};

const release = { version: "2026.08-v1", effectiveDate: "21 August 2026", updatedDate: "21 August 2026" };

export const policies: PolicyDefinition[] = [
  { ...release, slug: "booking-ticketing", title: "Booking and Ticketing Policy", summary: "How a quoted itinerary becomes a paid booking, airline order and, where issued, an e-ticket.", sections: [
    { heading: "Booking sequence", paragraphs: ["A search result or checkout review is not a booking. We revalidate availability and the complete final price before payment. Verified payment, airline order confirmation and ticket issuance are separate events.", "A booking is confirmed only when an airline booking reference is recorded. An e-ticket exists only when the supplier returns genuine ticket information."] },
    { heading: "Processing and recovery", paragraphs: ["If payment succeeds but supplier booking does not, the record enters recovery or manual review. We do not describe it as unpaid, create a second order silently or fabricate a reference.", "The secure dashboard is the source of truth for invoice, itinerary and ticket status; email is a notification channel."] },
  ] },
  { ...release, slug: "pricing-taxes-service-fees", title: "Pricing, Taxes and Service Fees Policy", summary: "What the final customer total includes and how Jay’s service fee is treated.", sections: [
    { heading: "Complete price disclosure", paragraphs: ["The final price includes applicable taxes, supplier charges and Jay Documentation Hub service fees. No mandatory charge is added after you confirm that final total.", "Jay charges a service fee or markup for facilitating, supporting and administering bookings. The internal percentage, supplier net price and margin are commercially confidential and are not presented as a government tax."] },
    { heading: "Changes and refunds", paragraphs: ["Supplier repricing before payment requires a fresh review and acknowledgement. Jay’s service fee is generally non-refundable after the requested booking or service is processed or fulfilled, subject to mandatory consumer law.", "If Jay cannot fulfil because of Jay’s error, a duplicate charge or system failure, we do not automatically retain the service fee. Any customer refund is capped at the amount paid and at the amount lawful in the relevant market."] },
  ] },
  { ...release, slug: "payment", title: "Payment Policy", summary: "How payments are authorized, verified, recorded and reconciled.", sections: [
    { heading: "Authorization and verification", paragraphs: ["Stripe processes card payment. A browser return page never proves payment; only a verified provider event changes the payment record to paid.", "We bind the amount and currency sent to Stripe to the server-calculated checkout snapshot and use idempotency controls to avoid duplicate sessions and records."] },
    { heading: "Failures, refunds and disputes", paragraphs: ["Failed or expired sessions are not paid bookings. Refunds, partial refunds and disputes are reconciled against the original payment and invoice without rewriting issued invoice history."] },
  ] },
  { ...release, version: "flight-checkout-2026-08-21-v1", slug: "cancellation-changes-refunds", title: "Cancellation, Changes and Refund Policy", summary: "Supplier rules, Jay service-fee treatment, refund calculations and realistic timelines.", sections: [
    { heading: "Supplier conditions control", paragraphs: ["Airline fare conditions, used segments and supplier restrictions control whether supplier funds are returnable. A supplier non-refundable fare remains supplier non-refundable; Jay will not describe it otherwise.", "A request is not a confirmed cancellation, change or refund. Supplier approval and returned funds may be required before a final outcome."] },
    { heading: "Refund calculation", paragraphs: ["The general calculation is supplier funds actually returned, less supplier cancellation or change penalties, less lawful non-refundable third-party or payment charges, less Jay’s disclosed non-refundable service fee, resulting in the net customer refund.", "We never deduct more than you paid or more than applicable law permits. We provide a customer-facing calculation without disclosing internal supplier margin. Partial refunds and supplier credits are described accurately."] },
    { heading: "Jay responsibility and timing", paragraphs: ["Jay’s service fee is generally non-refundable once processing or fulfilment has occurred. It is not automatically retained when Jay error, duplicate charging or system failure prevents fulfilment. Statutory rights override this general rule.", "Airline, Stripe and bank processing times are outside Jay’s sole control. Any estimate is informational and not a guaranteed settlement date."] },
  ] },
  { ...release, slug: "airline-supplier-terms", title: "Airline and Supplier Terms Policy", summary: "The distinction between Jay’s role and the rules imposed by airlines and other suppliers.", sections: [
    { heading: "Separate responsibilities", paragraphs: ["Jay facilitates and administers bookings; the operating airline or supplier provides the travel service. Carrier conditions of carriage and fare rules apply alongside these terms.", "Schedules, aircraft, terminals and operational decisions may change under supplier control. Jay communicates verified updates but does not invent confirmations."] },
  ] },
  { ...release, slug: "baggage-ancillaries", title: "Baggage and Ancillary Services Policy", summary: "How baggage, seats, meals and other optional airline services are requested and confirmed.", sections: [
    { heading: "Paid services", paragraphs: ["Only services currently returned and accepted by the airline integration are repriced and charged. A stale, rejected or currency-incompatible selection is removed or requires a new review.", "A seat or other paid extra is confirmed only when the provider confirms it. Availability may change before order creation."] },
    { heading: "Preferences", paragraphs: ["Meals, accessibility assistance and other non-chargeable preferences are requests, not guarantees. When an airline does not support a capability we say so rather than silently treating it as accepted."] },
  ] },
  { ...release, slug: "travel-documents-responsibility", title: "Travel Documents, Visa and Traveller Responsibility Policy", summary: "Traveller obligations for accurate identity, passport, visa and itinerary information.", sections: [
    { heading: "Traveller checks", paragraphs: ["You must provide accurate legal names, dates of birth and document details and verify passport validity, visas, transit permissions, health rules and entry requirements before travel.", "Jay may provide documentation support but does not guarantee a government, consulate, border authority or airline decision."] },
  ] },
  { ...release, slug: "document-security-retention", title: "Document Upload, Malware Scanning and Retention Policy", summary: "How uploaded documents are quarantined, scanned, linked and retained.", sections: [
    { heading: "Secure handling", paragraphs: ["New uploads are quarantined until malware scanning marks them clean. Only clean documents may be downloaded. Failed, infected or timed-out scans remain unavailable for review or safe retry.", "Traveller and trip links are optional and are accepted only for records owned by the authenticated account."] },
    { heading: "Retention", paragraphs: ["We limit file type and size, store access-controlled references and apply a retention review date. Legal, security or dispute obligations may require longer retention; otherwise deletion follows the account and retention process."] },
  ] },
  { ...release, slug: "subscriptions-business-email", title: "Subscription and Business Email Services Policy", summary: "Billing, access and service boundaries for recurring plans and business email services.", sections: [
    { heading: "Subscriptions", paragraphs: ["Plan pricing, interval and included entitlements are disclosed before Stripe checkout. Cancellation normally takes effect under the selected billing terms; elapsed access is not automatically refundable, subject to law."] },
    { heading: "Business email", paragraphs: ["Mailbox provisioning, domain verification and third-party platform rules may affect activation. Customers must use services lawfully and protect account credentials."] },
  ] },
  { ...release, slug: "privacy", title: "Privacy Policy", summary: "The information Jay uses to deliver travel, documentation and account services.", sections: [
    { heading: "Purpose and minimisation", paragraphs: ["We process account, traveller, booking, payment-reference and support information needed to deliver requested services, secure the platform and meet legal obligations. Payment card data is handled by Stripe rather than stored as full card details by Jay.", "We share necessary data with airlines, booking suppliers, document-security providers, email delivery services and authorities only for legitimate service, security or legal purposes."] },
    { heading: "Your choices", paragraphs: ["You may request access, correction or deletion through the secure account process. Some records must be retained for bookings, invoices, fraud prevention, disputes or law. Transactional messages remain separate from marketing consent."] },
  ] },
  { ...release, slug: "cookies", title: "Cookie Policy", summary: "Cookies and similar storage used for sessions, security, preferences and consented analytics.", sections: [
    { heading: "Categories", paragraphs: ["Strictly necessary storage supports authentication, checkout security and saved preferences. Optional analytics or marketing technologies should run only under the applicable consent setting.", "You can manage browser storage and available consent controls, although disabling essential storage may prevent account or checkout functions."] },
  ] },
  { ...release, slug: "terms", title: "Terms of Service", summary: "The general agreement for using Jay Documentation Hub and requesting services.", sections: [
    { heading: "Using the service", paragraphs: ["You must provide accurate information, use the platform lawfully and protect your credentials. Separate supplier terms and the policy accepted at checkout form part of a booking request.", "Jay provides documentation support and booking facilitation; it does not guarantee visas, border admission, airline operations or other third-party decisions."] },
    { heading: "Consumer rights", paragraphs: ["Nothing in these terms excludes rights that cannot lawfully be excluded. Governing-law, entity and market-specific provisions require qualified review for Kuwait, Uganda and every intended consumer market before real production launch."] },
  ] },
  { ...release, slug: "complaints-support", title: "Complaints and Customer Support Procedure", summary: "How to raise an issue and what information helps Jay investigate it safely.", sections: [
    { heading: "Raise and track a complaint", paragraphs: ["Contact support using the address shown on this site and provide the friendly booking or invoice reference, a concise description and the outcome requested. Never email payment-card details or passwords.", "We acknowledge, investigate and record material actions. Supplier-dependent issues may require external evidence, and escalation routes depend on the relevant market and provider."] },
  ] },
  { ...release, slug: "accessibility", title: "Accessibility Statement", summary: "Jay’s commitment to perceivable, operable and understandable digital services.", sections: [
    { heading: "Access and feedback", paragraphs: ["We aim for keyboard-operable controls, useful focus states, readable contrast, semantic labels and responsive layouts. Some supplier-provided content may have limitations outside Jay’s direct control.", "If a barrier prevents you from completing a task, contact support with the page, device and assistance needed so an accessible alternative can be arranged."] },
  ] },
];

export function getPolicy(slug: string) {
  return policies.find((policy) => policy.slug === slug);
}
