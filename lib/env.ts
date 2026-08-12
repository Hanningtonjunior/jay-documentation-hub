import "server-only";

const requiredServerEnvironment = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "DUFFEL_ACCESS_TOKEN",
  "JAY_MAIL_API_URL",
  "JAY_MAIL_API_KEY",
  "JAY_MAIL_TEMPLATE_CONSULTATION_REQUESTED",
  "JAY_MAIL_TEMPLATE_FLIGHT_REQUESTED",
  "JAY_MAIL_TEMPLATE_VISA_REQUESTED",
  "JAY_MAIL_TEMPLATE_HOTEL_REQUESTED",
  "JAY_MAIL_TEMPLATE_TRAVEL_ADVISOR_REQUESTED",
  "JAY_MAIL_TEMPLATE_DOCUMENT_UPLOADED",
  "JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED",
  "JAY_MAIL_TEMPLATE_FLIGHT_BOOKED",
  "JAY_MAIL_TEMPLATE_VISA_APPLICATION_CREATED",
  "JAY_MAIL_TEMPLATE_CONTACT_REQUESTED",
  "JAY_MAIL_TEMPLATE_STATUS_UPDATED",
  "JAY_MAIL_TEMPLATE_INVOICE_CREATED",
  "JAY_MAIL_TEMPLATE_SERVICE_REQUESTED",
] as const;

export function environmentStatus(environment: NodeJS.ProcessEnv = process.env) {
  const missing = requiredServerEnvironment.filter((key) => !environment[key]?.trim());
  return { ready: missing.length === 0, missing };
}

export function assertProductionEnvironment(environment: NodeJS.ProcessEnv = process.env) {
  const status = environmentStatus(environment);
  if (!status.ready) {
    throw new Error(`Missing required environment variables: ${status.missing.join(", ")}`);
  }
}
