import "server-only";

export const JAY_MAIL_TEMPLATE_ENV = {
  "consultation.requested": "JAY_MAIL_TEMPLATE_CONSULTATION_REQUESTED",
  "flight.requested": "JAY_MAIL_TEMPLATE_FLIGHT_REQUESTED",
  "visa.requested": "JAY_MAIL_TEMPLATE_VISA_REQUESTED",
  "hotel.requested": "JAY_MAIL_TEMPLATE_HOTEL_REQUESTED",
  "travel_advisor.requested": "JAY_MAIL_TEMPLATE_TRAVEL_ADVISOR_REQUESTED",
  "document.uploaded": "JAY_MAIL_TEMPLATE_DOCUMENT_UPLOADED",
  "payment.received": "JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED",
  "flight.booked": "JAY_MAIL_TEMPLATE_FLIGHT_BOOKED",
  "visa.application_created": "JAY_MAIL_TEMPLATE_VISA_APPLICATION_CREATED",
  "contact.requested": "JAY_MAIL_TEMPLATE_CONTACT_REQUESTED",
  "status.updated": "JAY_MAIL_TEMPLATE_STATUS_UPDATED",
  "invoice.created": "JAY_MAIL_TEMPLATE_INVOICE_CREATED",
  "service.requested": "JAY_MAIL_TEMPLATE_SERVICE_REQUESTED",
} as const;

export type JayMailTemplateEvent = keyof typeof JAY_MAIL_TEMPLATE_ENV;

export type JayMailTemplateResolution =
  | {
      configured: true;
      templateId: number;
      environmentVariable: string;
    }
  | {
      configured: false;
      code: "template_not_configured" | "invalid_template_configuration";
      environmentVariable: string;
    };

export function resolveJayMailTemplate(
  event: JayMailTemplateEvent,
  environment: NodeJS.ProcessEnv = process.env,
): JayMailTemplateResolution {
  const environmentVariable = JAY_MAIL_TEMPLATE_ENV[event];
  const rawValue = environment[environmentVariable]?.trim();

  if (!rawValue) {
    return {
      configured: false,
      code: "template_not_configured",
      environmentVariable,
    };
  }

  if (!/^[1-9]\d*$/.test(rawValue)) {
    return {
      configured: false,
      code: "invalid_template_configuration",
      environmentVariable,
    };
  }

  const templateId = Number(rawValue);

  if (!Number.isSafeInteger(templateId)) {
    return {
      configured: false,
      code: "invalid_template_configuration",
      environmentVariable,
    };
  }

  return {
    configured: true,
    templateId,
    environmentVariable,
  };
}
