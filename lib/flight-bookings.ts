import "server-only";

import { z } from "zod";
import { company } from "@/lib/constants";
import {
  createDuffelOrder,
  DuffelApiError,
  getDuffelOffer,
} from "@/lib/duffel";
import { jayMailIdempotency, sendJayMailEvent } from "@/lib/jay-mail-events";
import { auditLog } from "@/lib/logging";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { siteUrl } from "@/lib/utils";
export { calculateFlightPrice, flightMarkupPercent, roundCurrency, stripeMinorAmount } from "@/lib/flight-money";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export const checkoutPassengerSchema = z
  .object({
    passengerType: z.enum(["Adult", "Child", "Infant"]),
    title: z.enum(["Mr", "Mrs", "Ms", "Dr"]),
    firstName: z.string().trim().min(1).max(20),
    middleName: z.string().trim().max(20).optional(),
    lastName: z.string().trim().min(1).max(20),
    gender: z.enum(["Male", "Female"]),
    dateOfBirth: z.string().regex(datePattern),
    nationality: z.string().trim().min(2).max(80).optional(),
    passportNumber: z.string().trim().max(30).optional(),
    passportExpiry: z.string().regex(datePattern).optional(),
    countryOfIssue: z.string().trim().max(80).optional(),
    contactEmail: z.string().trim().email(),
    contactPhone: z.string().trim().min(7).max(30),
  })
  .passthrough();

export type CheckoutPassenger = z.infer<typeof checkoutPassengerSchema>;

type JsonRecord = Record<string, unknown>;

export type FlightBookingRecord = JsonRecord & {
  id: string;
  user_id: string;
  invoice_id: string;
  customer_email: string;
  stripe_session_id?: string | null;
  stripe_payment_intent_id?: string | null;
  duffel_offer_id: string;
  duffel_order_id?: string | null;
  booking_reference?: string | null;
  ticket_numbers?: string[] | null;
  flight_numbers?: string[] | null;
  operating_carriers?: string[] | null;
  airline?: string | null;
  origin?: string | null;
  destination?: string | null;
  departure?: string | null;
  arrival?: string | null;
  passenger_payload: CheckoutPassenger[];
  supplier_amount: number | string;
  customer_amount: number | string;
  customer_amount_minor: number;
  markup_amount: number | string;
  currency: string;
  status: string;
  raw_offer: JsonRecord;
  raw_order?: JsonRecord | null;
  ancillary_payload?: JsonRecord[] | null;
  booking_error?: JsonRecord | null;
  confirmation_email_sent_at?: string | null;
  cancellation_status?: string | null;
  refund_status?: string | null;
  created_at?: string;
  updated_at?: string;
};

export class FlightBookingError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly outcomeMayBeAmbiguous: boolean;

  constructor(
    code: string,
    message: string,
    options: { retryable?: boolean; outcomeMayBeAmbiguous?: boolean } = {},
  ) {
    super(message);
    this.name = "FlightBookingError";
    this.code = code;
    this.retryable = options.retryable ?? false;
    this.outcomeMayBeAmbiguous = options.outcomeMayBeAmbiguous ?? false;
  }
}

function record(value: unknown): JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function array(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function numericAmount(value: unknown, label: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new FlightBookingError("invalid_amount", `${label} is invalid.`);
  }
  return amount;
}

const countryCodeAliases: Record<string, string> = {
  bolivia: "BO",
  brunei: "BN",
  "czech republic": "CZ",
  iran: "IR",
  laos: "LA",
  moldova: "MD",
  "north korea": "KP",
  palestine: "PS",
  russia: "RU",
  "south korea": "KR",
  syria: "SY",
  taiwan: "TW",
  turkey: "TR",
  "united kingdom": "GB",
  "united states": "US",
  venezuela: "VE",
  vietnam: "VN",
};

function normalizedCountryName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function countryNameToIsoCode(value: string) {
  const candidate = value.trim();
  if (/^[a-z]{2}$/i.test(candidate)) return candidate.toUpperCase();

  const normalized = normalizedCountryName(candidate);
  const alias = countryCodeAliases[normalized];
  if (alias) return alias;

  const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
  for (let first = 65; first <= 90; first += 1) {
    for (let second = 65; second <= 90; second += 1) {
      const code = String.fromCharCode(first, second);
      const displayName = displayNames.of(code);
      if (displayName && normalizedCountryName(displayName) === normalized) return code;
    }
  }

  throw new FlightBookingError(
    "invalid_passport_country",
    "Select a valid passport-issuing country.",
  );
}

function expectedDuffelPassengerType(type: CheckoutPassenger["passengerType"]) {
  if (type === "Infant") return "infant_without_seat";
  return type.toLowerCase();
}

export function normalizeE164(input: string) {
  const trimmed = input.trim();
  if (!trimmed) throw new FlightBookingError("invalid_phone", "A phone number is required.");

  let digits = trimmed.replace(/[^\d+]/g, "");
  if ((digits.match(/\+/g) || []).length > 1 || (digits.includes("+") && !digits.startsWith("+"))) {
    throw new FlightBookingError("invalid_phone", "Enter a valid international phone number.");
  }

  if (digits.startsWith("00")) digits = `+${digits.slice(2)}`;
  if (!digits.startsWith("+")) {
    const countryCode = (process.env.DEFAULT_PHONE_COUNTRY_CODE || "966").replace(/\D/g, "");
    const national = digits.replace(/^0+/, "");
    digits = national.startsWith(countryCode)
      ? `+${national}`
      : `+${countryCode}${national}`;
  }

  if (!/^\+[1-9]\d{7,14}$/.test(digits)) {
    throw new FlightBookingError("invalid_phone", "Enter a valid E.164 phone number.");
  }

  return digits;
}

export function buildDuffelPassengers(
  offer: JsonRecord,
  passengerPayload: CheckoutPassenger[],
) {
  const offerPassengers = array(offer.passengers).map(record);
  if (!offerPassengers.length || offerPassengers.length !== passengerPayload.length) {
    throw new FlightBookingError(
      "passenger_count_mismatch",
      "Passenger details do not match the selected Duffel offer.",
    );
  }

  return passengerPayload.map((passenger, index) => {
    const offerPassenger = offerPassengers[index];
    const id = text(offerPassenger.id);
    if (!id.startsWith("pas_")) {
      throw new FlightBookingError(
        "missing_passenger_id",
        "The selected offer is missing a Duffel passenger ID.",
      );
    }

    const expectedType = expectedDuffelPassengerType(passenger.passengerType);
    const offerType = text(offerPassenger.type);
    if (offerType && offerType !== expectedType) {
      throw new FlightBookingError(
        "passenger_type_mismatch",
        `Passenger ${index + 1} must remain ${offerType.replaceAll("_", " ")} for this offer.`,
      );
    }

    const identityDocumentsRequired = offer.passenger_identity_documents_required === true;
    const supportedIdentityDocuments = array(
      offer.supported_passenger_identity_document_types,
    ).filter((type): type is string => typeof type === "string");
    const passportSupported = supportedIdentityDocuments.includes("passport");
    const passportProvided = Boolean(
      passenger.passportNumber && passenger.passportExpiry && passenger.countryOfIssue,
    );

    if (identityDocumentsRequired && !passportSupported) {
      throw new FlightBookingError(
        "unsupported_identity_document",
        "This airline requires an identity document type that checkout does not support.",
      );
    }
    if (identityDocumentsRequired && !passportProvided) {
      throw new FlightBookingError(
        "passport_required",
        `Passport details are required for passenger ${index + 1}.`,
      );
    }

    const identityDocuments = passportSupported && passportProvided
      ? [
          {
            type: "passport",
            unique_identifier: passenger.passportNumber!,
            issuing_country_code: countryNameToIsoCode(passenger.countryOfIssue!),
            expires_on: passenger.passportExpiry!,
          },
        ]
      : undefined;

    if (
      identityDocuments &&
      Date.parse(identityDocuments[0].expires_on) <= Date.now()
    ) {
      throw new FlightBookingError(
        "passport_expired",
        `Passenger ${index + 1}'s passport must be valid beyond today.`,
      );
    }

    return {
      id,
      title: passenger.title.toLowerCase(),
      given_name: passenger.firstName,
      family_name: passenger.lastName,
      born_on: passenger.dateOfBirth,
      gender: passenger.gender === "Male" ? "m" : "f",
      email: passenger.contactEmail,
      phone_number: normalizeE164(passenger.contactPhone),
      ...(identityDocuments ? { identity_documents: identityDocuments } : {}),
    };
  });
}

export function summarizeItinerary(source: JsonRecord) {
  const slices = array(source.slices).map(record);
  const segments = slices.flatMap((slice) => array(slice.segments).map(record));
  const firstSegment = segments[0] || {};
  const lastSegment = segments.at(-1) || {};
  const origin = record(firstSegment.origin);
  const destination = record(lastSegment.destination);
  const owner = record(source.owner);

  const flightNumbers = segments
    .map((segment) => {
      const carrier = record(segment.marketing_carrier);
      const code = text(carrier.iata_code);
      const number = text(segment.marketing_carrier_flight_number);
      return `${code}${number}`.trim();
    })
    .filter(Boolean);

  const operatingCarriers = Array.from(
    new Set(
      segments
        .map((segment) => text(record(segment.operating_carrier).name))
        .filter(Boolean),
    ),
  );

  return {
    airline: text(owner.name) || text(record(firstSegment.marketing_carrier).name) || null,
    origin: text(origin.iata_code) || null,
    destination: text(destination.iata_code) || null,
    departure: text(firstSegment.departing_at) || null,
    arrival: text(lastSegment.arriving_at) || null,
    flightNumbers,
    operatingCarriers,
  };
}

function orderTicketNumbers(order: JsonRecord) {
  return array(order.documents)
    .map(record)
    .filter((document) => text(document.type) === "electronic_ticket")
    .map((document) => text(document.unique_identifier))
    .filter(Boolean);
}

function safeBookingError(error: unknown) {
  if (error instanceof DuffelApiError) {
    return {
      provider: "duffel",
      code: error.code || "duffel_error",
      message: error.message,
      status: error.status,
      outcome_may_be_ambiguous: error.outcomeMayBeAmbiguous,
    };
  }
  if (error instanceof FlightBookingError) {
    return {
      provider: "application",
      code: error.code,
      message: error.message,
      outcome_may_be_ambiguous: error.outcomeMayBeAmbiguous,
    };
  }
  return {
    provider: "application",
    code: "booking_failed",
    message: error instanceof Error ? error.message : "Airline booking failed.",
    outcome_may_be_ambiguous: false,
  };
}

async function sendBookingConfirmation(booking: FlightBookingRecord, idempotencyKey: string) {
  const passengers = z.array(checkoutPassengerSchema).parse(booking.passenger_payload);
  const firstPassenger = passengers[0];
  const ticketNumbers = booking.ticket_numbers || [];

  const result = await sendJayMailEvent({
    event: "flight.booked",
    to: booking.customer_email,
    variables: {
      bookingId: booking.id,
      orderId: booking.duffel_order_id || "",
      status: booking.status,
      customerName: `${firstPassenger.firstName} ${firstPassenger.lastName}`,
      route: [booking.origin, booking.destination].filter(Boolean).join(" → "),
      airline: booking.airline || "",
      departure: booking.departure || "",
      arrival: booking.arrival || "",
      bookingReference: booking.booking_reference || "",
      ticketNumbers,
      flightNumbers: booking.flight_numbers || [],
      amount: Number(booking.customer_amount).toFixed(2),
      currency: booking.currency,
      bookingUrl: siteUrl(`/portal/bookings/${booking.id}`),
      supportContact: company.email,
    },
    idempotencyKey,
  });

  if (result.accepted) {
    const supabase = createSupabaseAdminClient();
    await supabase
      .from("flight_bookings")
      .update({ confirmation_email_sent_at: new Date().toISOString() })
      .eq("id", booking.id)
      .is("confirmation_email_sent_at", null);
  }

  return result;
}

export async function resendFlightBookingConfirmation(
  booking: FlightBookingRecord,
  actionId: string,
) {
  if (!booking.duffel_order_id) {
    throw new FlightBookingError(
      "booking_not_confirmed",
      "A confirmation cannot be sent before the airline order is created.",
    );
  }
  return sendBookingConfirmation(
    booking,
    jayMailIdempotency.flightBooked(`${booking.id}-resend-${actionId}`),
  );
}

export async function fulfillFlightBooking(bookingId: string) {
  const supabase = createSupabaseAdminClient();
  const { data: initial, error: readError } = await supabase
    .from("flight_bookings")
    .select("*")
    .eq("id", bookingId)
    .single();

  if (readError || !initial) {
    throw new FlightBookingError("booking_not_found", "Flight booking was not found.");
  }

  if (initial.duffel_order_id) {
    return { state: "already_fulfilled" as const, booking: initial as FlightBookingRecord };
  }

  const { data: claimed, error: claimError } = await supabase.rpc(
    "claim_flight_booking",
    { p_booking_id: bookingId },
  );

  if (claimError) throw new Error(`Unable to claim flight booking: ${claimError.message}`);
  if (!claimed) {
    const { data: current } = await supabase
      .from("flight_bookings")
      .select("*")
      .eq("id", bookingId)
      .single();
    return { state: "not_claimed" as const, booking: current as FlightBookingRecord };
  }

  const booking = initial as FlightBookingRecord;

  try {
    const latestOffer = await getDuffelOffer(booking.duffel_offer_id, true);
    const latestAmount = numericAmount(latestOffer.total_amount, "Duffel supplier amount");
    const expectedAmount = numericAmount(booking.supplier_amount, "Stored supplier amount");
    const latestCurrency = text(latestOffer.total_currency).toUpperCase();
    const selectedAncillaries = array(booking.ancillary_payload).map(record);
    const currentServices = array(latestOffer.available_services).map(record);
    const validatedAncillaries = selectedAncillaries.map((selected) => currentServices.find((service) => text(service.id) === text(selected.id))).filter((service): service is JsonRecord => Boolean(service));
    if (validatedAncillaries.length !== selectedAncillaries.length) throw new FlightBookingError("ancillary_unavailable_after_payment", "Payment was received, but an airline service is no longer available.");
    const ancillaryTotal = validatedAncillaries.reduce((sum, service) => {
      if (text(service.total_currency).toUpperCase() !== latestCurrency) throw new FlightBookingError("ancillary_currency_mismatch", "An airline service currency changed before booking.");
      return sum + numericAmount(service.total_amount, "Airline service amount");
    }, 0);

    if (
      Math.abs(latestAmount + ancillaryTotal - expectedAmount) >= 0.005 ||
      latestCurrency !== booking.currency.toUpperCase()
    ) {
      throw new FlightBookingError(
        "supplier_price_changed_after_payment",
        "Payment was received, but the supplier fare changed before booking.",
      );
    }

    const passengers = z.array(checkoutPassengerSchema).parse(booking.passenger_payload);
    const mappedPassengers = buildDuffelPassengers(latestOffer, passengers);
    const result = await createDuffelOrder({
      type: "instant",
      selected_offers: [booking.duffel_offer_id],
      passengers: mappedPassengers,
      payments: [
        {
          type: "balance",
          amount: expectedAmount.toFixed(2),
          currency: latestCurrency,
        },
      ],
      metadata: {
        invoice_id: booking.invoice_id,
        stripe_session_id: booking.stripe_session_id || "",
      },
      ...(validatedAncillaries.length ? { services: validatedAncillaries.map((service) => ({ id: text(service.id), quantity: 1 })) } : {}),
    });

    const order = result.data;
    const orderId = text(order.id);
    if (!orderId) throw new FlightBookingError("invalid_order", "Duffel returned no order ID.");

    const tickets = orderTicketNumbers(order);
    const itinerary = summarizeItinerary(order.slices ? order : latestOffer);
    const bookingReference = text(order.booking_reference) || null;
    const orderStatus = text(order.status) || "confirmed";
    const status = tickets.length ? "ticketed" : "booked";

    const { data: saved, error: saveError } = await supabase.rpc(
      "complete_flight_booking",
      {
        p_booking_id: booking.id,
        p_duffel_order_id: orderId,
        p_booking_reference: bookingReference,
        p_ticket_numbers: tickets,
        p_flight_numbers: itinerary.flightNumbers,
        p_operating_carriers: itinerary.operatingCarriers,
        p_airline: itinerary.airline,
        p_origin: itinerary.origin,
        p_destination: itinerary.destination,
        p_departure: itinerary.departure,
        p_arrival: itinerary.arrival,
        p_booking_status: status,
        p_order_status: orderStatus,
        p_raw_order: order,
        p_raw_offer: latestOffer,
      },
    );

    if (saveError || !saved || typeof saved !== "object") {
      throw new FlightBookingError(
        "order_persistence_failed",
        "The airline order was created but could not be persisted. Manual reconciliation is required.",
        { outcomeMayBeAmbiguous: true },
      );
    }

    const persisted = saved as FlightBookingRecord;
    try {
      await auditLog({
        action: "duffel_order_created",
        entityTable: "flight_bookings",
        entityId: booking.id,
        metadata: { duffelOrderId: orderId, bookingReference, status },
      });
    } catch (error) {
      console.error("Duffel order audit logging failed", {
        bookingId: booking.id,
        message: error instanceof Error ? error.message : "Unknown audit error",
      });
    }

    try {
      await sendBookingConfirmation(
        persisted,
        jayMailIdempotency.flightBooked(persisted.id),
      );
    } catch (error) {
      // The airline order is already durable. Email delivery must never roll the
      // booking or invoice back to a pending fulfillment state.
      console.error("Flight confirmation email failed", {
        bookingId: booking.id,
        message: error instanceof Error ? error.message : "Unknown email error",
      });
    }

    return { state: "fulfilled" as const, booking: persisted };
  } catch (error) {
    const safeError = safeBookingError(error);
    await supabase
      .from("flight_bookings")
      .update({
        status: "payment_received_booking_pending",
        booking_error: safeError,
      })
      .eq("id", booking.id)
      .is("duffel_order_id", null);
    await supabase
      .from("invoices")
      .update({ status: "payment_received_booking_pending" })
      .eq("id", booking.invoice_id)
      .neq("status", "ticketed");
    await supabase.from("duffel_orders").upsert(
      {
        user_id: booking.user_id,
        invoice_id: booking.invoice_id,
        flight_booking_id: booking.id,
        stripe_session_id: booking.stripe_session_id,
        status: "failed",
        passenger_payload: booking.passenger_payload,
        error: safeError,
      },
      { onConflict: "flight_booking_id" },
    );
    await auditLog({
      action: "duffel_order_failed",
      entityTable: "flight_bookings",
      entityId: booking.id,
      metadata: safeError,
    });
    throw error;
  }
}

export function publicBooking(booking: FlightBookingRecord) {
  return {
    id: booking.id,
    status: booking.status,
    airline: booking.airline,
    origin: booking.origin,
    destination: booking.destination,
    departure: booking.departure,
    arrival: booking.arrival,
    flightNumbers: booking.flight_numbers || [],
    operatingCarriers: booking.operating_carriers || [],
    passengers: booking.passenger_payload.map((passenger) => ({
      firstName: passenger.firstName,
      lastName: passenger.lastName,
      passengerType: passenger.passengerType,
    })),
    bookingReference: booking.booking_reference,
    ticketNumbers: booking.ticket_numbers || [],
    amountPaid: Number(booking.customer_amount),
    currency: booking.currency,
    duffelOrderId: booking.duffel_order_id,
    cancellationStatus: booking.cancellation_status,
    refundStatus: booking.refund_status,
    createdAt: booking.created_at,
    updatedAt: booking.updated_at,
  };
}
