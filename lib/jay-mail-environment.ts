export const JAY_MAIL_STAGING_PROJECT_REF = "hzowvbtgzukqlmazvtlm" as const;
export const JAY_MAIL_RETIRED_PROJECT_REF = "kvcbvwlchhggmlkfqkhz" as const;

export const HUB_JAY_MAIL_REQUIRED_VARIABLES = [
  "JAY_MAIL_API_URL",
  "JAY_MAIL_API_KEY",
  "JAY_MAIL_TEMPLATE_CONSULTATION_REQUESTED",
  "JAY_MAIL_TEMPLATE_FLIGHT_REQUESTED",
  "JAY_MAIL_TEMPLATE_VISA_REQUESTED",
  "JAY_MAIL_TEMPLATE_HOTEL_REQUESTED",
  "JAY_MAIL_TEMPLATE_TRAVEL_ADVISOR_REQUESTED",
  "JAY_MAIL_TEMPLATE_DOCUMENT_UPLOADED",
  "JAY_MAIL_TEMPLATE_FLIGHT_BOOKED",
  "JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED",
  "JAY_MAIL_TEMPLATE_VISA_APPLICATION_CREATED",
  "JAY_MAIL_TEMPLATE_CONTACT_REQUESTED",
  "JAY_MAIL_TEMPLATE_STATUS_UPDATED",
  "JAY_MAIL_TEMPLATE_INVOICE_CREATED",
  "JAY_MAIL_TEMPLATE_SERVICE_REQUESTED",
] as const;

export const JAY_MAIL_SERVICE_REQUIRED_VARIABLES = [
  "DATABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

type Environment = Record<string, string | undefined>;

function missingVariables(environment: Environment, required: readonly string[]) {
  return required.filter((key) => !environment[key]?.trim());
}

function projectRefFromSupabaseUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const match = url.hostname.match(/^([a-z0-9]{20})\.supabase\.co$/i);
    return match?.[1]?.toLowerCase() || null;
  } catch {
    return null;
  }
}

function projectRefFromDatabaseUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const direct = url.hostname.match(/^db\.([a-z0-9]{20})\.supabase\.co$/i)?.[1];
    const pooled = decodeURIComponent(url.username).match(/^postgres\.([a-z0-9]{20})$/i)?.[1];
    return (direct || pooled || "").toLowerCase() || null;
  } catch {
    return null;
  }
}

export function validateHubJayMailEnvironment(environment: Environment) {
  const missing = missingVariables(environment, HUB_JAY_MAIL_REQUIRED_VARIABLES);
  const errors: string[] = [];
  const apiUrl = environment.JAY_MAIL_API_URL?.trim();

  if (apiUrl) {
    try {
      const parsed = new URL(apiUrl);
      const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) {
        errors.push("JAY_MAIL_API_URL must use HTTPS outside local development.");
      }
    } catch {
      errors.push("JAY_MAIL_API_URL must be a valid absolute URL.");
    }
  }

  for (const name of HUB_JAY_MAIL_REQUIRED_VARIABLES.filter((key) => key.startsWith("JAY_MAIL_TEMPLATE_"))) {
    const value = environment[name]?.trim();
    if (value && !/^[1-9]\d*$/.test(value)) errors.push(`${name} must be a positive numeric template ID.`);
  }

  return { ready: missing.length === 0 && errors.length === 0, missing, errors };
}

export function validateJayMailStagingServiceEnvironment(environment: Environment) {
  const missing = missingVariables(environment, JAY_MAIL_SERVICE_REQUIRED_VARIABLES);
  const errors: string[] = [];
  const publicRef = projectRefFromSupabaseUrl(environment.NEXT_PUBLIC_SUPABASE_URL?.trim());
  const databaseRef = projectRefFromDatabaseUrl(environment.DATABASE_URL?.trim());

  if (environment.NEXT_PUBLIC_SUPABASE_URL && !publicRef) {
    errors.push("NEXT_PUBLIC_SUPABASE_URL is not a recognized Supabase project URL.");
  }
  if (environment.DATABASE_URL && !databaseRef) {
    errors.push("DATABASE_URL does not identify a Supabase direct or pooled project connection.");
  }
  if (publicRef === JAY_MAIL_RETIRED_PROJECT_REF || databaseRef === JAY_MAIL_RETIRED_PROJECT_REF) {
    errors.push(`The retired Jay Mail project ${JAY_MAIL_RETIRED_PROJECT_REF} must not be used.`);
  }
  if (publicRef && publicRef !== JAY_MAIL_STAGING_PROJECT_REF) {
    errors.push(`NEXT_PUBLIC_SUPABASE_URL must target Jay Mail staging project ${JAY_MAIL_STAGING_PROJECT_REF}.`);
  }
  if (databaseRef && databaseRef !== JAY_MAIL_STAGING_PROJECT_REF) {
    errors.push(`DATABASE_URL must target Jay Mail staging project ${JAY_MAIL_STAGING_PROJECT_REF}.`);
  }
  if (publicRef && databaseRef && publicRef !== databaseRef) {
    errors.push("Jay Mail DATABASE_URL and NEXT_PUBLIC_SUPABASE_URL target different projects.");
  }

  return {
    ready: missing.length === 0 && errors.length === 0,
    missing,
    errors,
    projectRef: publicRef === databaseRef ? publicRef : null,
  };
}
