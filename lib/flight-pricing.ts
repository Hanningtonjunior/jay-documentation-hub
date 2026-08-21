import { createHash } from "node:crypto";
import {
  amountToMinor,
  calculateFlightPriceMinor,
  formatMinorAmount,
} from "@/lib/flight-money";

type JsonRecord = Record<string, unknown>;

export const FLIGHT_CHECKOUT_POLICY_VERSION = "flight-checkout-2026-08-21-v1";
export const FLIGHT_PRICE_DISCLOSURE =
  "The final price includes applicable taxes, supplier charges and Jay Documentation Hub service fees.";

function record(value: unknown): JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function optionalMinor(value: unknown, currency: string) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  try {
    return amountToMinor(value, currency);
  } catch {
    return null;
  }
}

function publicFareCondition(value: unknown, currency: string) {
  const condition = record(value);
  const allowed = condition.allowed === true;
  const penaltyCurrency = text(condition.penalty_currency).toUpperCase();
  const penaltyMinor = penaltyCurrency === currency
    ? optionalMinor(condition.penalty_amount, currency)
    : null;
  return {
    allowed,
    penaltyAmount: penaltyMinor == null ? null : formatMinorAmount(penaltyMinor, currency),
    currency: penaltyMinor == null ? null : currency,
  };
}

export function calculateAuthoritativeFlightPrice(
  offer: JsonRecord,
  requestedServiceIds: string[],
  environment: Record<string, string | undefined> = process.env,
) {
  const offerId = text(offer.id);
  if (!/^off_[A-Za-z0-9]+$/.test(offerId)) throw new Error("Duffel returned an invalid offer.");
  const currency = text(offer.total_currency).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Duffel returned an invalid currency.");

  const offerMinor = amountToMinor(text(offer.total_amount), currency);
  if (offerMinor <= 0) throw new Error("Duffel returned an invalid fare.");

  const availableServices = Array.isArray(offer.available_services)
    ? offer.available_services.map(record)
    : [];
  const uniqueServiceIds = Array.from(new Set(requestedServiceIds)).sort();
  const selectedServices = uniqueServiceIds.map((serviceId) => {
    const service = availableServices.find((candidate) => text(candidate.id) === serviceId);
    if (!service) throw new Error("One or more airline services are no longer available.");
    if (text(service.total_currency).toUpperCase() !== currency) {
      throw new Error("An airline service uses a different currency.");
    }
    const totalMinor = amountToMinor(text(service.total_amount), currency);
    return {
      id: serviceId,
      type: text(service.type) || text(record(service.metadata).type) || "airline_service",
      passengerIds: Array.isArray(service.passenger_ids)
        ? service.passenger_ids.filter((value): value is string => typeof value === "string")
        : text(service.passenger_id) ? [text(service.passenger_id)] : [],
      segmentIds: Array.isArray(service.segment_ids)
        ? service.segment_ids.filter((value): value is string => typeof value === "string")
        : [],
      designator: text(record(service.metadata).designator) || null,
      totalMinor,
      totalAmount: formatMinorAmount(totalMinor, currency),
      currency,
    };
  });

  const extrasMinor = selectedServices.reduce((sum, service) => sum + service.totalMinor, 0);
  const supplierMinor = offerMinor + extrasMinor;
  const price = calculateFlightPriceMinor(supplierMinor, environment);
  const baseMinor = optionalMinor(offer.base_amount, currency);
  const taxMinor = optionalMinor(offer.tax_amount, currency);
  const mandatoryChargesMinor = baseMinor == null || taxMinor == null
    ? null
    : Math.max(0, offerMinor - baseMinor - taxMinor);
  const expiresAt = text(offer.expires_at) || null;
  const conditions = record(offer.conditions);

  const calculationKey = createHash("sha256")
    .update(JSON.stringify({
      offerId,
      serviceIds: uniqueServiceIds,
      customerMinor: price.customerMinor,
      currency,
      expiresAt,
      policyVersion: FLIGHT_CHECKOUT_POLICY_VERSION,
    }))
    .digest("hex");

  return {
    calculationKey,
    offerId,
    currency,
    expiresAt,
    selectedServices,
    internalSnapshot: {
      offerId,
      currency,
      supplierOfferMinor: offerMinor,
      supplierBaseMinor: baseMinor,
      supplierTaxMinor: taxMinor,
      supplierMandatoryChargesMinor: mandatoryChargesMinor,
      ancillaryMinor: extrasMinor,
      supplierTotalMinor: price.supplierMinor,
      markupMinor: price.markupMinor,
      markupBasisPoints: price.markupBasisPoints,
      customerTotalMinor: price.customerMinor,
      serviceIds: uniqueServiceIds,
      calculatedAt: new Date().toISOString(),
    },
    customerSnapshot: {
      currency,
      selectedExtras: selectedServices.map(({ id, type, designator, passengerIds, totalAmount }) => ({
        id,
        type,
        designator,
        passengerIds,
        totalAmount,
      })),
      extrasTotal: formatMinorAmount(extrasMinor, currency),
      finalTotal: formatMinorAmount(price.customerMinor, currency),
      finalTotalMinor: price.customerMinor,
      disclosure: FLIGHT_PRICE_DISCLOSURE,
      policyVersion: FLIGHT_CHECKOUT_POLICY_VERSION,
      fareConditions: {
        refundableBeforeDeparture: publicFareCondition(conditions.refund_before_departure, currency),
        changeableBeforeDeparture: publicFareCondition(conditions.change_before_departure, currency),
        supplierRulesControl: true,
      },
    },
    fareConditionSnapshot: {
      conditions,
      paymentRequirements: record(offer.payment_requirements),
      expiresAt,
      capturedAt: new Date().toISOString(),
    },
  };
}
