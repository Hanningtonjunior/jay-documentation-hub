import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function loadTypeScriptModule(relativePath) {
  const filename = path.join(root, relativePath);
  const output = ts.transpileModule(read(relativePath), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const moduleRecord = { exports: {} };
  new Function("require", "module", "exports", output)((specifier) => {
    if (specifier === "server-only") return {};
    throw new Error(`Unexpected import ${specifier}`);
  }, moduleRecord, moduleRecord.exports);
  return moduleRecord.exports;
}

const serviceMigration = read("supabase/migrations/20260812_01_service_cms.sql");
for (const slug of ["flights", "hotels", "visa-assistance", "travel-insurance", "airport-transfers", "cv-resume-cover-letters", "translations", "documentation-support", "consultations", "residency-immigration-guidance"]) {
  assert.match(serviceMigration, new RegExp(`'${slug.replaceAll("-", "\\-")}'`));
}
for (const field of ["summary", "full_description", "price_mode", "starting_price", "currency", "turnaround_time", "cta_label", "status", "seo_title", "seo_description", "display_order"]) {
  assert.match(serviceMigration, new RegExp(`services add column if not exists ${field}`));
}
assert.match(serviceMigration, /on conflict \(slug\) do update/);
assert.match(serviceMigration, /status = 'published'/);

const premiumMigration = read("supabase/migrations/20260812_02_premium_managed_services.sql");
for (const table of ["plans", "subscriptions", "subscription_status_history", "usage_counters", "service_requests", "service_request_events", "booking_change_requests"]) {
  assert.match(premiumMigration, new RegExp(`create table if not exists public\\.${table}`));
  assert.match(premiumMigration, new RegExp(`alter table public\\.${table} enable row level security`));
}
for (const code of ["free", "premium_customer", "managed_domain", "byo_domain", "staff", "agent", "owner_admin"]) {
  assert.match(premiumMigration, new RegExp(`'${code}'`));
}
assert.match(premiumMigration, /claim_stripe_webhook_event/);
assert.match(premiumMigration, /invoice_number_seq/);
assert.match(premiumMigration, /operator_can_access_service_request/);

const webhook = read("lib/stripe-webhooks.ts");
for (const event of ["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed", "checkout.session.expired", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "refund.created", "refund.updated", "charge.dispute.created", "charge.dispute.updated", "charge.dispute.closed"]) {
  assert.ok(webhook.includes(event), `Stripe lifecycle event missing: ${event}`);
}
assert.match(webhook, /claim_stripe_webhook_event/);
assert.match(webhook, /constructEvent\(\s*await request\.text\(\)/);

const flightModule = loadTypeScriptModule("lib/flight-money.ts");
const documentSecurity = loadTypeScriptModule("lib/document-security.ts");
const oldMarkup = process.env.FLIGHT_MARKUP_PERCENT;
process.env.FLIGHT_MARKUP_PERCENT = "3";
try {
  assert.deepEqual(flightModule.calculateFlightPrice(100), { supplierAmount: 100, customerAmount: 103, markupAmount: 3 });
  assert.equal(flightModule.stripeMinorAmount(103.25, "USD"), 10325);
  assert.equal(flightModule.stripeMinorAmount(103, "JPY"), 103);
} finally {
  if (oldMarkup === undefined) delete process.env.FLIGHT_MARKUP_PERCENT;
  else process.env.FLIGHT_MARKUP_PERCENT = oldMarkup;
}
assert.equal(documentSecurity.documentDownloadDecision("clean").allowed, true);
for (const [status, code] of [["pending", "scan_pending"], ["infected", "scan_rejected"], ["failed", "scan_failed"], ["timed_out", "scan_timed_out"]]) {
  const decision = documentSecurity.documentDownloadDecision(status);
  assert.equal(decision.allowed, false);
  assert.equal(decision.status, 423);
  assert.equal(decision.code, code);
}
assert.match(premiumMigration, /'infected'/);
assert.match(premiumMigration, /'timed_out'/);

assert.match(read("app/api/travellers/route.ts"), /enforceTravellerLimit/);
assert.match(read("app/api/portal/documents/route.ts"), /enforceDocumentStorageLimit/);
assert.match(read("app/api/service-requests/route.ts"), /getEntitlementSnapshot/);
assert.match(read("app/api/billing/checkout/route.ts"), /mode: "subscription"/);
assert.match(read("app/api/billing/checkout/route.ts"), /stripe_price_monthly_id/);
assert.doesNotMatch(read("supabase/seed.sql"), /demo@example\.com|advisor@example\.com|Miriam A\.|Abdullah K\.|Sarah N\./);
const middleware = read("middleware.ts");
for (const prefix of [
  "/api/admin/",
  "/api/billing/",
  "/api/bookings/",
  "/api/portal/",
  "/api/payments/checkout",
  "/api/service-requests",
]) {
  assert.ok(middleware.includes(`"${prefix}"`), `Protected API matcher missing: ${prefix}`);
}
assert.match(middleware, /apiError\("Authentication required\."\s*,\s*401\)/);
assert.match(middleware, /apiError\("Administrator permission required\."\s*,\s*403\)/);
const preflightSource = read("lib/staging-preflight.ts");
for (const requiredCheck of ["deploymentEnvironment", "hubSupabaseIdentity", "isolatedHubDatabase", "migrations", "stripeTestMode", "duffelTestMode", "jayMail", "documentScanner", "stripeRecurringPrices"]) {
  assert.ok(preflightSource.includes(requiredCheck), `Staging preflight check missing: ${requiredCheck}`);
}
assert.match(preflightSource, /cloudmersive_ready/);
assert.match(preflightSource, /unsupported_scanner_adapter/);
assert.match(preflightSource, /configuredTemplateCount/);
assert.match(preflightSource, /mappingsComplete/);
const hubStaging = loadTypeScriptModule("lib/hub-staging-environment.ts");
const projectRef = "abcdefghijklmnopqrst";
const unsignedJwt = (payload) => [
  Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url"),
  Buffer.from(JSON.stringify(payload)).toString("base64url"),
  "test-signature",
].join(".");
const validStagingEnvironment = {
  DEPLOYMENT_ENV: "staging",
  EXPECTED_HUB_SUPABASE_PROJECT_REF: projectRef,
  HUB_STAGING_DATABASE_URL: `postgresql://postgres.${projectRef}:password@aws-0-region.pooler.supabase.com:6543/postgres`,
  NEXT_PUBLIC_SITE_URL: "https://hub-staging.example.test",
  TRUSTED_ORIGINS: "https://hub-staging.example.test",
  NEXT_PUBLIC_SUPABASE_URL: `https://${projectRef}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: unsignedJwt({ ref: projectRef, role: "anon" }),
  SUPABASE_SERVICE_ROLE_KEY: unsignedJwt({ ref: projectRef, role: "service_role" }),
  STRIPE_SECRET_KEY: "sk_test_placeholder",
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_placeholder",
  STRIPE_WEBHOOK_SECRET: "whsec_placeholder",
  DUFFEL_ACCESS_TOKEN: "duffel_test_placeholder",
};
assert.equal(hubStaging.validateHubStagingEnvironment(validStagingEnvironment).ready, true);
assert.equal(hubStaging.validateHubStagingEnvironment({
  ...validStagingEnvironment,
  STRIPE_SECRET_KEY: "sk_live_forbidden",
}).ready, false);
assert.equal(hubStaging.validateHubStagingEnvironment({
  ...validStagingEnvironment,
  EXPECTED_HUB_SUPABASE_PROJECT_REF: "differentprojectrefxx",
}).ready, false);

console.log(JSON.stringify({
  serviceCmsContract: "passed",
  premiumSchemaAndRlsContract: "passed",
  subscriptionLifecycleContract: "passed",
  stripeLifecycleCoverage: "passed",
  flightMoney: "passed",
  serverEntitlementEnforcement: "passed",
  protectedApiAuthentication: "passed",
  failClosedStagingGuard: "passed",
  documentScanNegativeStates: "passed",
  stagingPreflightCoverage: "passed",
  productionFixtureRemoval: "passed",
}, null, 2));
