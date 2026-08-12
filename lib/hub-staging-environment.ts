export const HUB_STAGING_REQUIRED_VARIABLES = [
  "DEPLOYMENT_ENV",
  "EXPECTED_HUB_SUPABASE_PROJECT_REF",
  "HUB_STAGING_DATABASE_URL",
  "NEXT_PUBLIC_SITE_URL",
  "TRUSTED_ORIGINS",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "STRIPE_SECRET_KEY",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "DUFFEL_ACCESS_TOKEN",
] as const;

type Environment = Record<string, string | undefined>;

function projectRefFromSupabaseUrl(value: string | undefined) {
  if (!value) return null;
  try {
    return new URL(value).hostname.match(/^([a-z0-9]{20})\.supabase\.co$/i)?.[1]?.toLowerCase() || null;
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

function jwtClaims(value: string | undefined) {
  if (!value) return null;
  try {
    const segment = value.split(".")[1];
    if (!segment) return null;
    return JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function missingVariables(environment: Environment) {
  return HUB_STAGING_REQUIRED_VARIABLES.filter((name) => !environment[name]?.trim());
}

export function validateHubStagingEnvironment(environment: Environment) {
  const missing = missingVariables(environment);
  const errors: string[] = [];
  const expectedRef = environment.EXPECTED_HUB_SUPABASE_PROJECT_REF?.trim().toLowerCase() || null;
  const publicRef = projectRefFromSupabaseUrl(environment.NEXT_PUBLIC_SUPABASE_URL?.trim());
  const databaseRef = projectRefFromDatabaseUrl(environment.HUB_STAGING_DATABASE_URL?.trim());
  const anonClaims = jwtClaims(environment.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());
  const serviceClaims = jwtClaims(environment.SUPABASE_SERVICE_ROLE_KEY?.trim());

  if (environment.DEPLOYMENT_ENV && environment.DEPLOYMENT_ENV.trim().toLowerCase() !== "staging") {
    errors.push("DEPLOYMENT_ENV must be exactly staging.");
  }
  if (expectedRef && !/^[a-z0-9]{20}$/.test(expectedRef)) {
    errors.push("EXPECTED_HUB_SUPABASE_PROJECT_REF must be a 20-character Supabase project ref.");
  }
  if (environment.NEXT_PUBLIC_SUPABASE_URL && !publicRef) {
    errors.push("NEXT_PUBLIC_SUPABASE_URL is not a recognized hosted Supabase project URL.");
  }
  if (environment.HUB_STAGING_DATABASE_URL && !databaseRef) {
    errors.push("HUB_STAGING_DATABASE_URL does not identify a Supabase direct or pooled connection.");
  }
  for (const [label, ref] of [["NEXT_PUBLIC_SUPABASE_URL", publicRef], ["HUB_STAGING_DATABASE_URL", databaseRef]] as const) {
    if (expectedRef && ref && ref !== expectedRef) errors.push(`${label} does not match EXPECTED_HUB_SUPABASE_PROJECT_REF.`);
  }
  for (const [label, claims, requiredRole] of [
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", anonClaims, "anon"],
    ["SUPABASE_SERVICE_ROLE_KEY", serviceClaims, "service_role"],
  ] as const) {
    const claimRef = typeof claims?.ref === "string" ? claims.ref.toLowerCase() : null;
    if (expectedRef && claimRef && claimRef !== expectedRef) errors.push(`${label} belongs to a different Supabase project.`);
    if (claims && claims.role !== requiredRole) errors.push(`${label} does not carry the required ${requiredRole} role.`);
  }

  const siteUrl = environment.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      const parsed = new URL(siteUrl);
      if (parsed.protocol !== "https:") errors.push("NEXT_PUBLIC_SITE_URL must use HTTPS for staging.");
      if (["jaydocumentationhub.com", "www.jaydocumentationhub.com"].includes(parsed.hostname.toLowerCase())) {
        errors.push("NEXT_PUBLIC_SITE_URL must not target the production hostname.");
      }
    } catch {
      errors.push("NEXT_PUBLIC_SITE_URL must be an absolute URL.");
    }
  }
  const trustedOrigins = (environment.TRUSTED_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean);
  if (trustedOrigins.some((origin) => origin.includes("*"))) errors.push("TRUSTED_ORIGINS must not contain wildcards.");
  if (siteUrl && !trustedOrigins.includes(siteUrl.replace(/\/$/, ""))) {
    errors.push("TRUSTED_ORIGINS must include the exact NEXT_PUBLIC_SITE_URL origin.");
  }
  if (trustedOrigins.some((origin) => /^https:\/\/(?:www\.)?jaydocumentationhub\.com\/?$/i.test(origin))) {
    errors.push("TRUSTED_ORIGINS must not include a production origin in isolated staging.");
  }

  const stripeSecretMode = environment.STRIPE_SECRET_KEY?.startsWith("sk_test_") ? "test" : "invalid";
  const stripePublishableMode = environment.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_test_") ? "test" : "invalid";
  const duffelMode = environment.DUFFEL_ACCESS_TOKEN?.startsWith("duffel_test_") ? "test" : "invalid";
  if (environment.STRIPE_SECRET_KEY && stripeSecretMode !== "test") errors.push("STRIPE_SECRET_KEY must be a Stripe test-mode key.");
  if (environment.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY && stripePublishableMode !== "test") errors.push("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY must be a Stripe test-mode key.");
  if (environment.STRIPE_WEBHOOK_SECRET && !environment.STRIPE_WEBHOOK_SECRET.startsWith("whsec_")) errors.push("STRIPE_WEBHOOK_SECRET is not a recognized signing secret.");
  if (environment.DUFFEL_ACCESS_TOKEN && duffelMode !== "test") errors.push("DUFFEL_ACCESS_TOKEN must be a Duffel test-mode token.");

  return {
    ready: missing.length === 0 && errors.length === 0,
    missing,
    errors,
    expectedProjectRef: expectedRef,
    publicProjectMatches: Boolean(expectedRef && publicRef === expectedRef),
    databaseProjectMatches: Boolean(expectedRef && databaseRef === expectedRef),
    anonKeyProjectMatches: Boolean(expectedRef && anonClaims?.ref === expectedRef),
    serviceKeyProjectMatches: Boolean(expectedRef && serviceClaims?.ref === expectedRef),
    stripeSecretMode,
    stripePublishableMode,
    duffelMode,
  };
}
