import "server-only";

import { createHash } from "node:crypto";

import {
  JAY_MAIL_CAPABILITIES,
  sendJayMail,
  type JayMailSendResult,
} from "@/lib/jay-mail";
import {
  resolveJayMailTemplate,
} from "@/lib/jay-mail-templates";

export type JayMailEventVariables = {
  "consultation.requested": {
    customerName: string;
    requestId: string;
    topic: string;
    preferredDate: string;
  };
  "flight.requested": {
    customerName: string;
    requestId: string;
    departureCity: string;
    destinationCity: string;
    travelDate: string;
    returnDate?: string;
    passengers: number;
  };
  "visa.requested": {
    requestId: string;
    nationality: string;
    destinationCountry: string;
    purposeOfTravel: string;
    travelDate: string;
  };
  "hotel.requested": {
    customerName: string;
    requestId: string;
    destination: string;
    checkIn: string;
    checkOut: string;
    guests: number;
  };
  "travel_advisor.requested": {
    customerName: string;
    requestId: string;
    tripType: string;
    destination?: string;
    travelDates?: string;
  };
  "document.uploaded": {
    documentType: string;
    documentId: string;
    documentUrl?: string;
  };
  "payment.received": {
    amount: number;
    currency: string;
    reference: string;
    description: string;
  };
  "flight.booked": {
    bookingId: string;
    orderId: string;
    status: string;
    customerName: string;
    route: string;
    airline: string;
    departure: string;
    arrival: string;
    bookingReference: string;
    ticketNumbers: string[];
    flightNumbers: string[];
    amount?: string;
    currency?: string;
    bookingUrl: string;
    itineraryUrl?: string;
    ticketUrl?: string | null;
    invoiceNumber?: string;
    invoiceUrl?: string;
    supportContact: string;
  };
  "visa.application_created": {
    applicationId: string;
    reference: string;
    destinationCountry: string;
    status: string;
  };
  "contact.requested": {
    customerName?: string;
    requestId: string;
    summary: string;
  };
  "status.updated": {
    referenceId: string;
    status: string;
    context: string;
  };
  "invoice.created": {
    invoiceId: string;
    invoiceNumber?: string;
    invoiceUrl?: string;
    description: string;
    amount: number;
    currency: string;
    checkoutUrl?: string | null;
  };
  "service.requested": {
    requestId: string;
    reference: string;
    serviceName: string;
    customerName: string;
  };
};

export type JayMailEvent = keyof JayMailEventVariables;

type EventInput<Event extends JayMailEvent> = {
  event: Event;
  to: string;
  variables: JayMailEventVariables[Event];
  idempotencyKey: string;
};

export type JayMailEventInput = {
  [Event in JayMailEvent]: EventInput<Event>;
}[JayMailEvent];

export type JayMailSkippedResult = {
  ok: false;
  state: "skipped";
  code: "template_not_configured" | "invalid_template_configuration";
  retryable: false;
  idempotencyApplied: false;
  replyToApplied: false;
};

type JayMailEventDeliveryResult = JayMailSendResult | JayMailSkippedResult;

export type JayMailEventResult = {
  ok: boolean;
  accepted: boolean;
  event: JayMailEvent;
  templateId: number | null;
  capabilities: typeof JAY_MAIL_CAPABILITIES;
  deliveries: Array<{
    audience: "customer";
    result: JayMailEventDeliveryResult;
  }>;
};

const SUPPORT_REPLY_EVENTS = new Set<JayMailEvent>([
  "consultation.requested",
  "flight.requested",
  "visa.requested",
  "hotel.requested",
  "travel_advisor.requested",
  "payment.received",
  "flight.booked",
  "visa.application_created",
  "contact.requested",
  "status.updated",
  "invoice.created",
  "service.requested",
]);

function stableSegment(value: string) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("A durable identifier is required for Jay Mail idempotency");

  if (/^[A-Za-z0-9._-]+$/.test(trimmed) && trimmed.length <= 120) {
    return trimmed;
  }

  return `sha256-${createHash("sha256").update(trimmed).digest("hex")}`;
}

function stableKey(...parts: string[]) {
  const readable = parts.map(stableSegment).join(":");
  if (readable.length <= 200) return readable;

  return `${stableSegment(parts[0])}:sha256-${createHash("sha256")
    .update(parts.slice(1).join(":"))
    .digest("hex")}`;
}

export const jayMailIdempotency = {
  consultationRequested: (consultationId: string) =>
    stableKey("consultation", consultationId, "requested"),
  flightRequested: (flightRequestId: string) =>
    stableKey("flight-request", flightRequestId, "requested"),
  visaRequested: (visaRequestId: string) =>
    stableKey("visa-request", visaRequestId, "requested"),
  hotelRequested: (hotelRequestId: string) =>
    stableKey("hotel-request", hotelRequestId, "requested"),
  travelAdvisorRequested: (advisorRequestId: string) =>
    stableKey("advisor-request", advisorRequestId, "requested"),
  documentUploaded: (documentId: string) =>
    stableKey("document", documentId, "uploaded"),
  paymentReceived: (providerReference: string) =>
    stableKey("payment", providerReference, "received"),
  flightBooked: (bookingId: string) =>
    stableKey("flight-booking", bookingId, "booked"),
  visaApplicationCreated: (applicationId: string) =>
    stableKey("visa-application", applicationId, "created"),
  contactRequested: (contactId: string) =>
    stableKey("contact", contactId, "requested"),
  statusUpdated: (resource: string, recordId: string, status: string) =>
    stableKey("status", resource, recordId, status),
  invoiceCreated: (invoiceId: string) =>
    stableKey("invoice", invoiceId, "created"),
  serviceRequested: (requestId: string) =>
    stableKey("service-request", requestId, "created"),
} as const;

function configuredSupportReplyTo(event: JayMailEvent) {
  if (!SUPPORT_REPLY_EVENTS.has(event)) return undefined;

  const replyTo = process.env.JAY_MAIL_SUPPORT_REPLY_TO?.trim();
  if (!replyTo) return undefined;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo)) {
    console.warn("[jay-mail] Ignoring invalid support Reply-To configuration", { event });
    return undefined;
  }

  return replyTo;
}

function skippedResult(
  event: JayMailEvent,
  code: JayMailSkippedResult["code"],
  environmentVariable: string,
): JayMailEventResult {
  const result: JayMailSkippedResult = {
    ok: false,
    state: "skipped",
    code,
    retryable: false,
    idempotencyApplied: false,
    replyToApplied: false,
  };

  console.warn("[jay-mail] Transactional email skipped because its template is not configured", {
    event,
    code,
    environmentVariable,
  });

  return {
    ok: false,
    accepted: false,
    event,
    templateId: null,
    capabilities: JAY_MAIL_CAPABILITIES,
    deliveries: [{ audience: "customer", result }],
  };
}

function logDeliveryState(event: JayMailEvent, result: JayMailSendResult) {
  if (result.ok) {
    if (result.state === "in_progress") {
      console.warn("[jay-mail] Transactional email is still being processed", {
        event,
        code: result.code,
        status: result.status,
        retryAfter: result.retryAfter,
      });
    }
    return;
  }

  if (result.code === "idempotency_conflict") {
    console.error("[jay-mail] Idempotency conflict indicates an integration defect", {
      event,
      code: result.code,
      status: result.status,
    });
    return;
  }

  if (result.code === "delivery_outcome_ambiguous") {
    console.error("[jay-mail] Transactional email requires delivery reconciliation", {
      event,
      code: result.code,
      status: result.status,
    });
    return;
  }

  console.error("[jay-mail] Transactional email delivery failed", {
    event,
    code: result.code,
    status: result.status,
    retryAfter: result.retryAfter,
    retryable: result.retryable,
  });
}

export async function sendJayMailEvent(input: JayMailEventInput): Promise<JayMailEventResult> {
  const template = resolveJayMailTemplate(input.event);

  if (!template.configured) {
    return skippedResult(input.event, template.code, template.environmentVariable);
  }

  try {
    const result = await sendJayMail({
      templateId: template.templateId,
      to: input.to,
      variables: {
        event: input.event,
        ...input.variables,
      },
      idempotencyKey: input.idempotencyKey,
      replyTo: configuredSupportReplyTo(input.event),
    });

    logDeliveryState(input.event, result);

    return {
      ok: result.ok,
      accepted: result.ok,
      event: input.event,
      templateId: template.templateId,
      capabilities: JAY_MAIL_CAPABILITIES,
      deliveries: [{ audience: "customer", result }],
    };
  } catch {
    const result: JayMailSendResult = {
      ok: false,
      state: "failed",
      code: "network_error",
      retryable: true,
      idempotencyApplied: true,
      replyToApplied: false,
    };

    logDeliveryState(input.event, result);

    return {
      ok: false,
      accepted: false,
      event: input.event,
      templateId: template.templateId,
      capabilities: JAY_MAIL_CAPABILITIES,
      deliveries: [{ audience: "customer", result }],
    };
  }
}
