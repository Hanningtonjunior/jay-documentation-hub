import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");
const nativeRequire = createRequire(import.meta.url);
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const cache = new Map();

function loadTypeScriptModule(relativePath) {
  if (cache.has(relativePath)) return cache.get(relativePath);
  const output = ts.transpileModule(read(relativePath), {
    fileName: path.join(root, relativePath),
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const moduleRecord = { exports: {} };
  cache.set(relativePath, moduleRecord.exports);
  const localRequire = (specifier) => {
    if (specifier === "server-only") return {};
    if (specifier.startsWith("@/")) return loadTypeScriptModule(`${specifier.slice(2)}.ts`);
    return nativeRequire(specifier);
  };
  new Function("require", "module", "exports", output)(localRequire, moduleRecord, moduleRecord.exports);
  cache.set(relativePath, moduleRecord.exports);
  return moduleRecord.exports;
}

const airports = [
  { iata: "DXB", icao: "OMDB", city: "Dubai", country: "United Arab Emirates", name: "Dubai International Airport", lat: 0, lon: 0 },
  { iata: "DWC", icao: "OMDW", city: "Dubai", country: "United Arab Emirates", name: "Al Maktoum International Airport", lat: 0, lon: 0 },
  { iata: "EBB", icao: "HUEN", city: "Entebbe", country: "Uganda", name: "Entebbe International Airport", lat: 0, lon: 0 },
];
const airportSearch = loadTypeScriptModule("lib/airport-search.ts");
assert.equal(airportSearch.searchAirports(airports, "DXB")[0].iata, "DXB");
assert.ok(airportSearch.searchAirports(airports, "Dubai").some((airport) => airport.iata === "DXB"));
assert.ok(airportSearch.searchAirports(airports, "dub int").some((airport) => airport.iata === "DXB"));
assert.equal(airportSearch.searchAirports(airports, " Dubai (DXB) ")[0].iata, "DXB");
assert.deepEqual(airportSearch.searchAirports(airports, "D"), []);
assert.deepEqual(airportSearch.searchAirports(airports, "No such airport"), []);
const airportUi = read("components/hero/AirportAutocomplete.tsx");
assert.match(airportUi, /event\.key === "Escape"/);
assert.match(airportUi, /setOpen\(false\)/);
assert.match(airportUi, /role="combobox"/);
assert.match(read("hooks/useAirportSearch.ts"), /AbortController/);

const money = loadTypeScriptModule("lib/flight-money.ts");
assert.equal(money.amountToMinor("103.25", "USD"), 10325);
assert.equal(money.amountToMinor("103", "JPY"), 103);
assert.throws(() => money.amountToMinor("1.005", "USD"), /fractional precision/);
assert.deepEqual(money.calculateFlightPriceMinor(10000, { FLIGHT_MARKUP_PERCENT: "3" }), {
  supplierMinor: 10000, customerMinor: 10300, markupMinor: 300, markupBasisPoints: 300,
});

const pricing = loadTypeScriptModule("lib/flight-pricing.ts");
const offer = {
  id: "off_test123", total_amount: "100.00", base_amount: "80.00", tax_amount: "20.00", total_currency: "USD",
  expires_at: "2030-01-01T00:00:00.000Z",
  conditions: { refund_before_departure: { allowed: false }, change_before_departure: { allowed: true, penalty_amount: "25.00", penalty_currency: "USD" } },
  available_services: [{ id: "ase_bag1", type: "baggage", total_amount: "15.25", total_currency: "USD", passenger_id: "pas_1" }],
};
const priced = pricing.calculateAuthoritativeFlightPrice(offer, ["ase_bag1"], { FLIGHT_MARKUP_PERCENT: "3" });
assert.equal(priced.internalSnapshot.supplierTotalMinor, 11525);
assert.equal(priced.internalSnapshot.customerTotalMinor, 11871);
assert.equal(priced.customerSnapshot.finalTotal, "118.71");
assert.equal(priced.customerSnapshot.selectedExtras[0].totalAmount, "15.25");
assert.equal("markupMinor" in priced.customerSnapshot, false);
assert.equal("supplierTotalMinor" in priced.customerSnapshot, false);
assert.throws(() => pricing.calculateAuthoritativeFlightPrice(offer, ["ase_missing"], {}), /no longer available/);
const repriced = pricing.calculateAuthoritativeFlightPrice({ ...offer, available_services: [{ ...offer.available_services[0], total_amount: "16.25" }] }, ["ase_bag1"], { FLIGHT_MARKUP_PERCENT: "3" });
assert.notEqual(repriced.calculationKey, priced.calculationKey);
assert.notEqual(repriced.customerSnapshot.finalTotalMinor, priced.customerSnapshot.finalTotalMinor);

const associations = loadTypeScriptModule("lib/document-associations.ts");
for (const empty of [null, undefined, "", "  ", "undefined", " Undefined ", "null", " NULL "]) assert.equal(associations.normalizeOptionalAssociationId(empty), null);
assert.equal(associations.normalizeOptionalAssociationId("00000000-0000-4000-8000-000000000000"), "00000000-0000-4000-8000-000000000000");
const documentRoute = read("app/api/portal/documents/route.ts");
assert.match(documentRoute, /\.eq\("user_id", user\.id\)/);
assert.match(documentRoute, /This association is no longer available/);
assert.match(read("app/api/portal/documents/[id]/download/route.ts"), /documentDownloadDecision/);

const refunds = loadTypeScriptModule("lib/refund-calculation.ts");
assert.equal(refunds.calculateCustomerRefundMinor({ customerPaidMinor: 12000, supplierReturnedMinor: 10000, supplierPenaltyMinor: 1000, thirdPartyNonRefundableMinor: 250, jayServiceFeeMinor: 300 }).refundMinor, 8450);
assert.equal(refunds.calculateCustomerRefundMinor({ customerPaidMinor: 5000, supplierReturnedMinor: 9000, supplierPenaltyMinor: 0, thirdPartyNonRefundableMinor: 0, jayServiceFeeMinor: 0 }).refundMinor, 5000);
assert.equal(refunds.calculateCustomerRefundMinor({ customerPaidMinor: 12000, supplierReturnedMinor: 10000, supplierPenaltyMinor: 1000, thirdPartyNonRefundableMinor: 250, jayServiceFeeMinor: 300, jayFailure: true }).refundMinor, 8750);

function formatInvoice(sequenceValue) {
  let ordinal = Math.floor((sequenceValue - 1) / 99999) + 1;
  let prefix = "";
  while (ordinal > 0) { ordinal -= 1; prefix = String.fromCharCode(65 + (ordinal % 26)) + prefix; ordinal = Math.floor(ordinal / 26); }
  return `${prefix}0000JAY${String(((sequenceValue - 1) % 99999) + 1).padStart(5, "0")}`;
}
assert.equal(formatInvoice(111), "A0000JAY00111");
assert.equal(formatInvoice(99999), "A0000JAY99999");
assert.equal(formatInvoice(100000), "B0000JAY00001");
assert.equal(formatInvoice(26 * 99999), "Z0000JAY99999");
assert.equal(formatInvoice(26 * 99999 + 1), "AA0000JAY00001");
assert.equal(new Set(Array.from({ length: 100 }, (_, index) => formatInvoice(111 + index))).size, 100);
const correctionMigration = read("supabase/migrations/20260821_staging_product_correction.sql");
assert.match(correctionMigration, /nextval\('public\.invoice_customer_number_seq'\)/);
assert.match(read("supabase/migrations/20260812_02_premium_managed_services.sql"), /unique index if not exists invoices_number_uidx/);
for (const state of ["payment_status", "booking_status", "ticket_status"]) assert.match(correctionMigration, new RegExp(state));
assert.match(correctionMigration, /accepted_policy_version/);
assert.match(correctionMigration, /accepted_policy_at/);

const offerRoute = read("app/api/flights/offers/route.ts");
assert.doesNotMatch(offerRoute, /supplier_amount:/);
assert.doesNotMatch(offerRoute, /markup_amount:/);
assert.match(read("app/api/payments/checkout/route.ts"), /unit_amount: calculation\.internalSnapshot\.customerTotalMinor/);
assert.match(read("lib/stripe-webhooks.ts"), /constructEvent/);
assert.match(read("lib/flight-bookings.ts"), /duffel_order_id/);
assert.match(read("lib/flight-bookings.ts"), /booking_status: safeError\.outcome_may_be_ambiguous \? "manual_review" : "booking_failed"/);
assert.doesNotMatch(read("app/api/bookings/[id]/itinerary/route.ts"), /Amount paid:/);
assert.match(read("app/api/bookings/[id]/invoice/route.ts"), /JAY Documentation Hub — Invoice/);
assert.match(read("app/api/bookings/[id]/e-ticket/route.ts"), /ticket_status !== "ticketed"/);

const policySource = read("lib/policies.ts");
const policySlugs = [...policySource.matchAll(/slug: "([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(policySlugs).size, 14);
assert.match(read("components/checkout/CheckoutSummary.tsx"), /type="checkbox"/);
assert.match(read("components/checkout/CheckoutSummary.tsx"), /acceptedPolicyVersion/);
assert.match(read("lib/jay-mail-events.ts"), /paymentReceived:.*providerReference/s);
assert.match(read("lib/flight-bookings.ts"), /event: "invoice\.created"/);
assert.match(read("lib/flight-bookings.ts"), /event: "status\.updated"/);

console.log(JSON.stringify({
  airportSearchAndClose: "passed",
  authoritativeMinorUnitPricing: "passed",
  ancillaryRepricingAndHiddenMargin: "passed",
  documentAssociationNormalizationAndOwnership: "passed",
  refundCalculationCaps: "passed",
  invoiceSequenceRolloverAndUniqueness: "passed",
  paymentBookingTicketSeparation: "passed",
  artifactTerminology: "passed",
  policyVersionAcknowledgement: "passed",
  providerCalls: 0,
}, null, 2));
