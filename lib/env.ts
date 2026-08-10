import "server-only";

const requiredServerEnvironment = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "DUFFEL_ACCESS_TOKEN",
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
