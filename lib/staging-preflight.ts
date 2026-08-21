import "server-only";

import Stripe from "stripe";
import {
  JAY_MAIL_STAGING_API_URL,
  JAY_MAIL_STAGING_TEMPLATE_IDS,
  validateHubJayMailStagingEnvironment,
} from "@/lib/jay-mail-environment";
import { validateHubStagingEnvironment } from "@/lib/hub-staging-environment";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { cloudmersiveScannerConfigured } from "@/lib/malware-scanner";
import { amountToMinor } from "@/lib/flight-money";

const expectedServiceSlugs = [
  "flights",
  "hotels",
  "visa-assistance",
  "travel-insurance",
  "airport-transfers",
  "cv-resume-cover-letters",
  "translations",
  "documentation-support",
  "consultations",
  "residency-immigration-guidance",
] as const;

const paidPlanCodes = ["premium_customer", "managed_domain", "byo_domain"] as const;

function failureCode(error: unknown) {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") return error.code;
  return "request_failed";
}

function expectedMinorAmount(amount: unknown, currency: unknown) {
  const code = String(currency || "").toUpperCase();
  if ((typeof amount !== "string" && typeof amount !== "number") || !/^[A-Z]{3}$/.test(code)) return null;
  try { return amountToMinor(amount, code); } catch { return null; }
}

async function checkJayMailHealth() {
  try {
    const response = await fetch(`${JAY_MAIL_STAGING_API_URL}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    const payload: unknown = await response.json();
    const ready = Boolean(
      response.status === 200 &&
      payload &&
      typeof payload === "object" &&
      "status" in payload &&
      payload.status === "ready" &&
      "readiness" in payload &&
      payload.readiness &&
      typeof payload.readiness === "object" &&
      "database" in payload.readiness &&
      payload.readiness.database === "ready",
    );
    return { ready, status: response.status };
  } catch {
    return { ready: false, status: null };
  }
}

async function checkDatabase() {
  try {
    const supabase = createSupabaseAdminClient();
    const [services, plans, subscriptions, serviceRequests, documents, correctedBookings, correctedInvoices, bookingArtifacts, policyVersions, refundabilityRules] = await Promise.all([
      supabase.from("services").select("slug,status,display_order").in("slug", [...expectedServiceSlugs]),
      supabase.from("plans").select("code,status,price_monthly,price_yearly,currency,stripe_price_monthly_id,stripe_price_yearly_id").in("code", [...paidPlanCodes]),
      supabase.from("subscriptions").select("id").limit(1),
      supabase.from("service_requests").select("id").limit(1),
      supabase.from("documents").select("id,malware_scan_status,retention_until").limit(1),
      supabase.from("flight_bookings").select("id,payment_status,booking_status,ticket_status,price_snapshot,accepted_policy_version").limit(1),
      supabase.from("invoices").select("id,invoice_number,payment_status,invoice_status,issued_at").limit(1),
      supabase.from("booking_artifacts").select("id,artifact_type,status").limit(1),
      supabase.from("policy_versions").select("slug,version,status").eq("status", "published"),
      supabase.from("refundability_rules").select("id,status,platform_risk_classification").limit(1),
    ]);
    const errors = {
      services: services.error ? failureCode(services.error) : null,
      plans: plans.error ? failureCode(plans.error) : null,
      subscriptions: subscriptions.error ? failureCode(subscriptions.error) : null,
      serviceRequests: serviceRequests.error ? failureCode(serviceRequests.error) : null,
      documents: documents.error ? failureCode(documents.error) : null,
      correctedBookings: correctedBookings.error ? failureCode(correctedBookings.error) : null,
      correctedInvoices: correctedInvoices.error ? failureCode(correctedInvoices.error) : null,
      bookingArtifacts: bookingArtifacts.error ? failureCode(bookingArtifacts.error) : null,
      policyVersions: policyVersions.error ? failureCode(policyVersions.error) : null,
      refundabilityRules: refundabilityRules.error ? failureCode(refundabilityRules.error) : null,
    };
    const serviceSlugs = new Set((services.data || []).map((service) => service.slug));
    const serviceCatalogComplete = expectedServiceSlugs.every((slug) => serviceSlugs.has(slug));
    const publishedPolicyCount = new Set((policyVersions.data || []).map((policy) => policy.slug)).size;
    const productCorrectionReady = publishedPolicyCount === 14;
    const migrationsApplied = Object.values(errors).every((code) => code === null) && serviceCatalogComplete && productCorrectionReady;
    return {
      migrationsApplied,
      serviceCatalogCount: serviceSlugs.size,
      serviceCatalogComplete,
      productCorrectionReady,
      publishedPolicyCount,
      errors,
      plans: plans.data || [],
    };
  } catch (error) {
    return {
      migrationsApplied: false,
      serviceCatalogCount: 0,
      serviceCatalogComplete: false,
      productCorrectionReady: false,
      publishedPolicyCount: 0,
      errors: { connection: failureCode(error) },
      plans: [] as Array<Record<string, unknown>>,
    };
  }
}

async function checkStripePrices(plans: Array<Record<string, unknown>>) {
  const secret = process.env.STRIPE_SECRET_KEY || "";
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
  const testMode = secret.startsWith("sk_test_") && publishable.startsWith("pk_test_");
  if (!testMode) return { testMode: false, mappingsComplete: false, mappedPlanCount: 0, verifiedPriceCount: 0 };

  const stripe = new Stripe(secret, { apiVersion: "2025-02-24.acacia" });
  let mappedPlanCount = 0;
  let verifiedPriceCount = 0;
  for (const code of paidPlanCodes) {
    const plan = plans.find((candidate) => candidate.code === code);
    if (!plan) continue;
    const monthlyId = typeof plan.stripe_price_monthly_id === "string" ? plan.stripe_price_monthly_id : "";
    const yearlyId = typeof plan.stripe_price_yearly_id === "string" ? plan.stripe_price_yearly_id : "";
    if (!monthlyId || !yearlyId || plan.price_monthly == null || plan.price_yearly == null) continue;
    mappedPlanCount += 1;
    for (const [priceId, interval, configuredAmount] of [
      [monthlyId, "month", plan.price_monthly],
      [yearlyId, "year", plan.price_yearly],
    ] as const) {
      try {
        const price = await stripe.prices.retrieve(priceId);
        if (
          price.active &&
          !price.livemode &&
          price.type === "recurring" &&
          price.recurring?.interval === interval &&
          price.currency.toUpperCase() === String(plan.currency || "").toUpperCase() &&
          price.unit_amount === expectedMinorAmount(configuredAmount, plan.currency)
        ) verifiedPriceCount += 1;
      } catch {
        // A missing or inaccessible price is an incomplete mapping; no provider details are exposed.
      }
    }
  }
  return { testMode, mappingsComplete: mappedPlanCount === paidPlanCodes.length && verifiedPriceCount === paidPlanCodes.length * 2, mappedPlanCount, verifiedPriceCount };
}

export async function runStagingPreflight(environment: NodeJS.ProcessEnv = process.env) {
  const hub = validateHubStagingEnvironment(environment);
  const jayMailConfig = validateHubJayMailStagingEnvironment(environment);
  const configuredTemplateCount = Object.entries(JAY_MAIL_STAGING_TEMPLATE_IDS)
    .filter(([name, expectedId]) => environment[name]?.trim() === expectedId).length;
  const [database, jayMailHealth] = await Promise.all([checkDatabase(), checkJayMailHealth()]);
  const stripe = await checkStripePrices(database.plans as Array<Record<string, unknown>>);
    const scannerName =
    environment.DOCUMENT_MALWARE_SCANNER?.trim() || "";

  const scannerConfigured =
    cloudmersiveScannerConfigured(environment);

  const scanner = {
    configured: scannerConfigured,
    operational: scannerConfigured,
    code: scannerConfigured
      ? "cloudmersive_ready"
      : !scannerName
        ? "DOCUMENT_MALWARE_SCANNER_missing"
        : scannerName !== "cloudmersive"
          ? "unsupported_scanner_adapter"
          : "CLOUDMERSIVE_API_KEY_missing",
  };
  const identityMatches = hub.publicProjectMatches && hub.databaseProjectMatches && hub.anonKeyProjectMatches && hub.serviceKeyProjectMatches;
  const isolatedDatabase = environment.DEPLOYMENT_ENV?.trim() === "staging" && identityMatches;
  const jayMail = {
    ready: jayMailConfig.ready && jayMailHealth.ready,
    apiUrlExact: environment.JAY_MAIL_API_URL?.trim() === JAY_MAIL_STAGING_API_URL,
    apiKeyConfigured: Boolean(environment.JAY_MAIL_API_KEY?.trim()),
    healthReady: jayMailHealth.ready,
    healthStatus: jayMailHealth.status,
    configuredTemplateCount,
    expectedTemplateCount: Object.keys(JAY_MAIL_STAGING_TEMPLATE_IDS).length,
    exactTemplateMappings: configuredTemplateCount === Object.keys(JAY_MAIL_STAGING_TEMPLATE_IDS).length,
    missing: jayMailConfig.missing,
    errors: jayMailConfig.errors,
  };
  const checks = {
    hubEnvironment: { ready: hub.ready, missing: hub.missing, errors: hub.errors },
    deploymentEnvironment: { ready: environment.DEPLOYMENT_ENV?.trim() === "staging", requiredValue: "staging" },
    hubSupabaseIdentity: { ready: identityMatches, expectedProjectConfigured: Boolean(hub.expectedProjectRef), publicProjectMatches: hub.publicProjectMatches, databaseProjectMatches: hub.databaseProjectMatches, anonKeyProjectMatches: hub.anonKeyProjectMatches, serviceKeyProjectMatches: hub.serviceKeyProjectMatches },
    isolatedHubDatabase: { ready: isolatedDatabase },
    migrations: { ready: database.migrationsApplied, serviceCatalogCount: database.serviceCatalogCount, serviceCatalogComplete: database.serviceCatalogComplete, productCorrectionReady: database.productCorrectionReady, publishedPolicyCount: database.publishedPolicyCount, errors: database.errors },
    stripeTestMode: { ready: stripe.testMode },
    duffelTestMode: { ready: environment.DUFFEL_ACCESS_TOKEN?.startsWith("duffel_test_") === true },
    jayMail,
    documentScanner: { ready: scanner.configured && scanner.operational, ...scanner },
    stripeRecurringPrices: { ready: stripe.mappingsComplete, mappedPlanCount: stripe.mappedPlanCount, requiredPlanCount: paidPlanCodes.length, verifiedPriceCount: stripe.verifiedPriceCount, requiredPriceCount: paidPlanCodes.length * 2 },
  };
  const blockedGates = Object.entries(checks).filter(([, value]) => !value.ready).map(([name]) => name);
  return { ready: blockedGates.length === 0, checks, blockedGates, checkedAt: new Date().toISOString() };
}
