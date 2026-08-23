import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import process from "node:process";

import {
  installBrowserDiagnostics,
  sanitizeBrowserDiagnostic,
  waitForBrowserAuthentication,
} from "./e2e-browser-auth.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { createClient } = require("@supabase/supabase-js");

const REQUIRED_STAGING_URL =
  "https://jay-documentation-hub-staging.vercel.app";
const REQUIRED_VERCEL_PROJECT_ID = "prj_vOG5u5VTIzFM4Ut5dt7LPnEdP0nD";
const REQUIRED_VERCEL_PROJECT_NAME = "jay-documentation-hub-staging";
const REQUIRED_SUPABASE_REF = "albwthssfrxgcrfvbcco";
const REQUIRED_JAY_MAIL_URL = "https://jay-mail-staging.vercel.app";
const REQUIRED_POLICY_VERSION = "flight-checkout-2026-08-21-v1";
const SYNTHETIC_FULL_NAME = "Codex Test Traveller";
const FRIENDLY_INVOICE_PATTERN = /^[A-Z]+0000JAY[0-9]{5}$/;
const resumeExistingUnpaid = process.argv.includes("--resume-existing-unpaid");

const phaseState = {
  phase: "configuration",
  providerMutationStarted: false,
  paymentSubmitAttempted: false,
  webhookDeliveryAttempted: false,
  replayAttempted: false,
};

function requiredValue(key) {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`${key} is required.`);
  return value;
}
function requireTestConfiguration() {
  const baseUrl = requiredValue("E2E_BASE_URL");
  const deploymentEnvironment = requiredValue("DEPLOYMENT_ENV");
  const expectedProjectRef = requiredValue("EXPECTED_HUB_SUPABASE_PROJECT_REF");
  const supabaseUrl = requiredValue("NEXT_PUBLIC_SUPABASE_URL");
  const supabaseServiceRoleKey = requiredValue("SUPABASE_SERVICE_ROLE_KEY");
  const stripeSecretKey = requiredValue("STRIPE_SECRET_KEY");
  const stripePublishableKey = requiredValue("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY");
  const stripeWebhookSecret = requiredValue("STRIPE_WEBHOOK_SECRET");
  const duffelAccessToken = requiredValue("DUFFEL_ACCESS_TOKEN");
  const jayMailApiUrl = requiredValue("JAY_MAIL_API_URL");
  const jayMailApiKey = requiredValue("JAY_MAIL_API_KEY");
  const email = requiredValue("E2E_TEST_EMAIL").toLowerCase();

  for (const key of [
    "JAY_MAIL_TEMPLATE_FLIGHT_BOOKED",
    "JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED",
    "JAY_MAIL_TEMPLATE_INVOICE_CREATED",
  ]) {
    requiredValue(key);
  }

  assert.equal(baseUrl, REQUIRED_STAGING_URL, "E2E_BASE_URL is not the exact staging URL.");
  assert.equal(deploymentEnvironment, "staging", "DEPLOYMENT_ENV must be staging.");
  assert.equal(
    expectedProjectRef,
    REQUIRED_SUPABASE_REF,
    "The expected Supabase project ref is not the authorized staging ref.",
  );
  assert.equal(
    new URL(supabaseUrl).hostname,
    `${REQUIRED_SUPABASE_REF}.supabase.co`,
    "Supabase URL is not the pinned staging project.",
  );
  assert.equal(
    new URL(jayMailApiUrl).origin,
    REQUIRED_JAY_MAIL_URL,
    "Jay Mail is not the exact staging service.",
  );
  assert.ok(stripeSecretKey.startsWith("sk_test_"), "Stripe secret key is not test mode.");
  assert.ok(
    stripePublishableKey.startsWith("pk_test_"),
    "Stripe browser key is not test mode.",
  );
  assert.ok(
    stripeWebhookSecret.startsWith("whsec_"),
    "Stripe webhook secret has an invalid shape.",
  );
  assert.ok(
    duffelAccessToken.startsWith("duffel_test_"),
    "Duffel access token is not test mode.",
  );
  assert.ok(jayMailApiKey.length > 0, "Jay Mail staging API key is missing.");
  assert.match(email, /^[^@\s]+@[^@\s]+\.[^@\s]+$/, "E2E_TEST_EMAIL is invalid.");
  assert.doesNotMatch(
    email,
    /@(example\.com|example\.org|example\.net|test|invalid|localhost)$/i,
    "E2E_TEST_EMAIL must be an authorized deliverable inbox.",
  );

  const project = JSON.parse(
    readFileSync(new URL("../.vercel/project.json", import.meta.url), "utf8"),
  );
  assert.equal(
    project.projectId,
    REQUIRED_VERCEL_PROJECT_ID,
    "The repository is linked to a different Vercel project ID.",
  );
  assert.equal(
    project.projectName,
    REQUIRED_VERCEL_PROJECT_NAME,
    "The repository is linked to a different Vercel project name.",
  );

  return {
    baseUrl,
    edgePath:
      process.env.E2E_BROWSER_PATH ||
      "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    email,
    supabaseServiceRoleKey,
    supabaseUrl,
  };
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function responseJson(response, context) {
  const body = await response.json().catch(() => null);
  if (!body || typeof body !== "object") {
    throw new Error(`${context} returned an invalid JSON response (HTTP ${response.status}).`);
  }
  return body;
}

async function verifyStagingPreflight(baseUrl) {
  const response = await fetch(`${baseUrl}/api/health/staging-preflight`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });
  const body = await responseJson(response, "Staging preflight");

  assert.equal(response.status, 200, "Staging preflight did not return HTTP 200.");
  assert.equal(body.ready, true, "Staging preflight is not ready.");
  assert.deepEqual(body.blockedGates, [], "Staging preflight has blocked gates.");
  assert.equal(
    body.checks?.hubSupabaseIdentity?.ready,
    true,
    "Staging preflight did not verify the Supabase identity.",
  );
  assert.equal(
    body.checks?.hubSupabaseIdentity?.databaseProjectMatches,
    true,
    "The deployed database project does not match the pinned staging identity.",
  );
  assert.equal(
    body.checks?.migrations?.productCorrectionReady,
    true,
    "The product-correction migration is not ready.",
  );
  assert.equal(
    body.checks?.migrations?.publishedPolicyCount,
    14,
    "The published policy count is not 14.",
  );
  assert.equal(body.checks?.stripeTestMode?.ready, true, "Stripe is not test mode.");
  assert.equal(body.checks?.duffelTestMode?.ready, true, "Duffel is not test mode.");
  assert.equal(body.checks?.jayMail?.ready, true, "Jay Mail staging is not ready.");
  assert.equal(
    body.checks?.documentScanner?.ready,
    true,
    "Cloudmersive staging is not ready.",
  );

  return {
    checkedAt: body.checkedAt || null,
    policyCount: body.checks?.migrations?.publishedPolicyCount,
    productCorrectionReady: body.checks?.migrations?.productCorrectionReady,
    blockedGates: body.blockedGates,
  };
}

function sanitizedFrameUrl(frame) {
  try {
    const parsed = new URL(frame.url());
    return sanitizeBrowserDiagnostic(`${parsed.origin}${parsed.pathname}`);
  } catch {
    return sanitizeBrowserDiagnostic(frame.url());
  }
}

async function stripeFrameEvidence(page) {
  return Promise.all(page.frames().map(async (frame, index) => ({
    index,
    url: sanitizedFrameUrl(frame),
    name: sanitizeBrowserDiagnostic(frame.name()),
    title: sanitizeBrowserDiagnostic(await frame.title().catch(() => "")),
    inputs: await frame.locator("input").evaluateAll((elements) =>
      elements.slice(0, 50).map((element) => ({
        id: element.getAttribute("id"),
        name: element.getAttribute("name"),
        type: element.getAttribute("type"),
        autocomplete: element.getAttribute("autocomplete"),
        placeholder: element.getAttribute("placeholder"),
        ariaLabel: element.getAttribute("aria-label"),
        role: element.getAttribute("role"),
        checked: element instanceof HTMLInputElement ? element.checked : false,
        visible: Boolean(element.getClientRects().length),
        disabled: element.hasAttribute("disabled"),
      })),
    ).catch(() => []),
  })));
}

async function findStripeField(page, selectors) {
  for (const frame of page.frames()) {
    for (const selector of selectors) {
      const locator = frame.locator(selector).first();
      if (await locator.count().catch(() => 0) && await locator.isVisible().catch(() => false)) {
        return { frame, locator, selector };
      }
    }
  }
  return null;
}

async function fillInAnyFrame(page, selectors, value, fieldName) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const found = await findStripeField(page, selectors);
    if (found) {
      await found.locator.fill(value);
      return { frameIndex: page.frames().indexOf(found.frame), selector: found.selector };
    }
    await page.waitForTimeout(500);
  }
  const evidence = await stripeFrameEvidence(page);
  throw new Error(
    `Stripe ${fieldName} field was not found: ${selectors.join(", ")}. ` +
      `Rendered frame/input evidence: ${JSON.stringify(evidence)}`,
  );
}

async function stripeCardControlEvidence(frame, radio) {
  return radio.evaluate((element) => {
    const label = element.id
      ? document.querySelector(`label[for="${CSS.escape(element.id)}"]`)
      : null;
    let clickable = element.parentElement;
    while (clickable && !/^(A|BUTTON|LABEL)$/.test(clickable.tagName) && clickable.getAttribute("role") !== "button") {
      clickable = clickable.parentElement;
    }
    const rect = element.getBoundingClientRect();
    const panel = element.id
      ? document.querySelector(`[aria-labelledby="${CSS.escape(element.id)}"]`)
      : null;
    return {
      tag: element.tagName,
      id: element.id,
      type: element.getAttribute("type"),
      checked: element instanceof HTMLInputElement ? element.checked : null,
      ariaChecked: element.getAttribute("aria-checked"),
      ariaExpanded: element.getAttribute("aria-expanded"),
      parentTag: element.parentElement?.tagName || null,
      parentRole: element.parentElement?.getAttribute("role") || null,
      labelText: label?.textContent?.trim().slice(0, 120) || null,
      clickableTag: clickable?.tagName || null,
      clickableRole: clickable?.getAttribute("role") || null,
      visible: Boolean(element.getClientRects().length),
      boundingBox: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      panelExists: Boolean(panel),
      panelHidden: panel?.hasAttribute("hidden") || panel?.getAttribute("aria-hidden") === "true" || null,
    };
  }).catch(() => ({ error: "card control inspection failed" }));
}

async function waitForStripeCardControl(page, timeoutMs = 15_000) {
  const startedAt = Date.now();
  let attached = false;
  let lastAttachedEvidence = null;

  while (Date.now() - startedAt < timeoutMs) {
    for (const frame of page.frames()) {
      const radio = frame.locator(
        '#payment-method-accordion-item-title-card, input[name="payment-method-accordion-item-title"][value="card"], [role="radio"][aria-label*="Card" i]',
      ).first();
      if (await radio.count().catch(() => 0)) {
        attached = true;
        lastAttachedEvidence = await stripeCardControlEvidence(frame, radio);
        if (await radio.isVisible().catch(() => false)) return { frame, radio };
      }
    }
    await page.waitForTimeout(250);
  }

  const evidence = await stripeFrameEvidence(page);
  const reason = attached ? "Card attached but never became visible" : "Card never attached";
  throw new Error(
    `Stripe Card readiness timed out after ${Date.now() - startedAt}ms: ${reason}. ` +
      `Checkout URL: ${sanitizedFrameUrl(page.mainFrame())}. ` +
      `Page title: ${sanitizeBrowserDiagnostic(await page.title().catch(() => ""))}. ` +
      `Last Card evidence: ${JSON.stringify(lastAttachedEvidence)}. ` +
      `Frame evidence: ${JSON.stringify(evidence)}`,
  );
}

async function selectStripeCard(page) {
  const cardControl = await waitForStripeCardControl(page);

  const { frame, radio } = cardControl;
  const attempts = [
    async () => radio.click(),
    async () => frame.locator('label[for="payment-method-accordion-item-title-card"]').first().click(),
    async () => radio.locator("xpath=..").click(),
    async () => radio.check({ force: true }),
    async () => radio.press("Space"),
    async () => radio.press("Enter"),
  ];
  const evidence = [];

  for (const attempt of attempts) {
    await attempt().catch(() => {});
    const state = await stripeCardControlEvidence(frame, radio);
    evidence.push(state);
    const checked = await radio.isChecked().catch(() => false);
    const selected = checked || state.ariaChecked === "true" || state.ariaExpanded === "true";
    if (selected) return { frame, radio, state };
    await page.waitForTimeout(250);
  }

  throw new Error(
    `Stripe Card payment method could not be selected. ` +
      `Card control evidence: ${JSON.stringify(evidence)}. ` +
      `Frame evidence: ${JSON.stringify(await stripeFrameEvidence(page))}`,
  );
}

async function selectCountryIfPresent(page) {
  for (const frame of page.frames()) {
    const select = frame
      .locator('select[name="billingCountry"], select[autocomplete="country"]')
      .first();
    if (await select.isVisible().catch(() => false)) {
      await select.selectOption("GB");
      return;
    }
  }
}

async function payStripeCheckout(page, checkoutUrl, baseUrl) {
  phaseState.phase = "stripe-checkout-loading";
  await page.goto(checkoutUrl, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });

  // Stripe Checkout can render alternative payment methods with Card collapsed.
  // Do not inspect or fill card fields until Stripe positively confirms Card.
  phaseState.phase = "stripe-card-selection";
  await selectStripeCard(page);
  phaseState.phase = "stripe-card-fields";
  const cardSelectors = [
    'input[name="cardNumber"]',
    'input[autocomplete="cc-number"]',
    'input[aria-label*="card number" i]',
    'input[placeholder*="card number" i]',
  ];
  const cardField = await findStripeField(page, cardSelectors);
  if (!cardField) {
    throw new Error(
      `Stripe card form did not render after Card selection. ` +
        `Rendered frame/input evidence: ${JSON.stringify(await stripeFrameEvidence(page))}`,
    );
  }
  await fillInAnyFrame(
    page,
    cardSelectors,
    "4242424242424242",
    "card number",
  );
  await fillInAnyFrame(
    page,
    [
      'input[name="cardExpiry"]',
      'input[autocomplete="cc-exp"]',
      'input[aria-label*="expiration" i]',
      'input[aria-label*="expiry" i]',
      'input[placeholder*="MM" i][placeholder*="YY" i]',
    ],
    "1234",
    "expiry",
  );
  await fillInAnyFrame(
    page,
    [
      'input[name="cardCvc"]',
      'input[autocomplete="cc-csc"]',
      'input[aria-label*="security code" i]',
      'input[aria-label*="cvc" i]',
      'input[placeholder*="CVC" i]',
    ],
    "123",
    "CVC",
  );

  phaseState.phase = "stripe-payment";
  for (const frame of page.frames()) {
    const name = frame
      .locator('input[name="billingName"], input[autocomplete="cc-name"]')
      .first();
    if (await name.isVisible().catch(() => false)) {
      await name.fill(SYNTHETIC_FULL_NAME);
      break;
    }
  }
  await selectCountryIfPresent(page);
  for (const frame of page.frames()) {
    const postal = frame
      .locator('input[name="billingPostalCode"], input[autocomplete="postal-code"]')
      .first();
    if (await postal.isVisible().catch(() => false)) {
      await postal.fill("SW1A 1AA");
      break;
    }
  }

  const submit = page
    .locator('button[type="submit"]')
    .filter({ hasText: /pay|book/i })
    .last();
  phaseState.paymentSubmitAttempted = true;
  await submit.click({ timeout: 30_000 });
  await page.waitForURL(`${baseUrl}/payment/success**`, { timeout: 120_000 });
}

async function browserJson(page, path, init = {}) {
  return page.evaluate(
    async ({ requestPath, requestInit }) => {
      const response = await fetch(requestPath, {
        ...requestInit,
        headers: {
          Accept: "application/json",
          ...(requestInit.headers || {}),
        },
      });
      return {
        status: response.status,
        body: await response.json().catch(() => null),
      };
    },
    { requestPath: path, requestInit: init },
  );
}

async function listUsersByEmail(supabase, email) {
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1_000,
    });
    if (error) throw new Error(`Unable to inspect synthetic users: ${error.message}`);
    const match = data.users.find(
      (candidate) => candidate.email?.trim().toLowerCase() === email,
    );
    if (match) return match;
    if (data.users.length < 1_000) return null;
  }
  throw new Error("Synthetic user inspection exceeded the safe pagination limit.");
}

async function relatedUserCounts(supabase, userId) {
  const counts = {};
  for (const table of ["flight_bookings", "payments", "duffel_orders", "invoices"]) {
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) throw new Error(`Unable to inspect ${table}: ${error.message}`);
    counts[table] = count || 0;
  }
  return counts;
}

async function one(supabase, table, column, value) {
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .eq(column, value)
    .single();
  if (error) throw new Error(`${table} read failed: ${error.message}`);
  return data;
}

async function countRows(supabase, table, filters) {
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  for (const [column, value] of Object.entries(filters)) query = query.eq(column, value);
  const { count, error } = await query;
  if (error) throw new Error(`${table} count failed: ${error.message}`);
  return count || 0;
}

async function bookingReplayCounts(supabase, booking, checkoutAttemptId, eventId) {
  const [bookings, invoices, payments, orders, notifications, artifacts, webhookEvents] =
    await Promise.all([
      countRows(supabase, "flight_bookings", { id: booking.id }),
      countRows(supabase, "invoices", { checkout_attempt_id: checkoutAttemptId }),
      countRows(supabase, "payments", { flight_booking_id: booking.id }),
      countRows(supabase, "duffel_orders", { flight_booking_id: booking.id }),
      countRows(supabase, "notifications", {
        entity_table: "flight_bookings",
        entity_id: booking.id,
      }),
      countRows(supabase, "booking_artifacts", { booking_id: booking.id }),
      countRows(supabase, "stripe_webhook_events", { id: eventId }),
    ]);
  return { bookings, invoices, payments, orders, notifications, artifacts, webhookEvents };
}

async function readWebhookState(supabase, eventId) {
  const { data, error } = await supabase
    .from("stripe_webhook_events")
    .select("id, status, error, processed_at")
    .eq("id", eventId)
    .maybeSingle();
  if (error) throw new Error(`Stripe webhook event read failed: ${error.message}`);
  return data;
}

async function waitForWebhookState(supabase, eventId, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let current = null;
  while (Date.now() < deadline) {
    current = await readWebhookState(supabase, eventId);
    if (current?.status === "processed" || current?.status === "failed") return current;
    await delay(1_000);
  }
  return current;
}

function selectAncillary(services, currency) {
  const priority = { baggage: 0, seat: 1 };
  return services
    .filter(
      (service) =>
        service &&
        typeof service.id === "string" &&
        /^(?:ase|aso|ser)_[A-Za-z0-9]+$/.test(service.id) &&
        String(service.total_currency || "").toUpperCase() === currency &&
        Number.isFinite(Number(service.total_amount)),
    )
    .sort((left, right) => {
      const leftPriority = priority[left.type] ?? 2;
      const rightPriority = priority[right.type] ?? 2;
      return leftPriority - rightPriority || Number(left.total_amount) - Number(right.total_amount);
    })[0];
}

async function selectOfferWithAncillary(page, offers) {
  for (const offer of offers.slice(0, 10)) {
    if (!offer?.id || offer.passengers?.length !== 1) continue;
    const response = await browserJson(page, "/api/flights/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ offerId: offer.id }),
    });
    if (response.status !== 200 || !Array.isArray(response.body?.services)) continue;
    const service = selectAncillary(
      response.body.services,
      String(offer.total_currency || "").toUpperCase(),
    );
    if (service) return { offer, service };
  }
  return null;
}

function assertSelectedPreferenceAndExtra(booking, passenger, serviceId) {
  const preference = Array.isArray(booking.preference_payload)
    ? booking.preference_payload[0]
    : null;
  assert.equal(preference?.meal?.value, passenger.mealPreference);
  assert.equal(preference?.meal?.status, "requested_not_guaranteed");
  assert.equal(preference?.specialAssistance?.value, passenger.specialAssistance);
  assert.equal(preference?.specialAssistance?.status, "requested_not_guaranteed");

  const requestedExtras = Array.isArray(booking.ancillary_payload)
    ? booking.ancillary_payload
    : [];
  assert.equal(requestedExtras.length, 1, "Exactly one airline extra was not persisted.");
  assert.equal(requestedExtras[0]?.id, serviceId, "The selected extra ID was not persisted.");
  assert.deepEqual(booking.price_snapshot?.serviceIds, [serviceId]);
  assert.equal(booking.customer_price_snapshot?.selectedExtras?.[0]?.id, serviceId);

  const confirmedExtras = Array.isArray(booking.confirmed_ancillary_payload)
    ? booking.confirmed_ancillary_payload
    : [];
  assert.equal(
    confirmedExtras.length,
    1,
    "Exactly one confirmed Duffel airline extra was not persisted.",
  );
}

const config = requireTestConfiguration();
const acceptanceStartedAt = new Date().toISOString();
const supabase = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const runId = `${Date.now()}-${randomUUID().slice(0, 8)}`;
const password = `Codex-E2E-${randomUUID()}!`;
let acceptanceComplete = false;
let acceptanceResult = null;
let browser;
let diagnostics;
let failure = null;
let userId = null;
let userPreparedForRun = false;
let roleElevated = false;
let resumeTransaction = null;
let cleanup = { attempted: false, removed: false, preservedReason: null };

try {
  phaseState.phase = "staging-preflight";
  const preflight = await verifyStagingPreflight(config.baseUrl);

  phaseState.phase = "database-contract";
  const requiredTables = [
    "profiles",
    "duffel_quotes",
    "duffel_offers",
    "invoices",
    "flight_bookings",
    "duffel_orders",
    "payments",
    "payment_history",
    "notifications",
    "stripe_webhook_events",
    "audit_logs",
    "booking_artifacts",
    "policy_versions",
  ];
  const tableChecks = await Promise.all(
    requiredTables.map(async (table) => {
      const { error } = await supabase.from(table).select("id").limit(1);
      return error ? { table, code: error.code || "unknown" } : null;
    }),
  );
  const missingTables = tableChecks.filter(Boolean);
  assert.deepEqual(missingTables, [], "Pinned staging database contract is incomplete.");

  phaseState.phase = "synthetic-user-safety";
  const existingUser = await listUsersByEmail(supabase, config.email);
  let testUser;

  if (existingUser) {
    assert.equal(
      typeof existingUser.user_metadata?.e2e_run_id,
      "string",
      "Refusing to modify an existing account without the E2E marker.",
    );
    assert.equal(
      existingUser.user_metadata?.full_name,
      SYNTHETIC_FULL_NAME,
      "Refusing to modify an existing non-E2E account.",
    );
    const counts = await relatedUserCounts(supabase, existingUser.id);
    const cleanSyntheticUser =
      counts.flight_bookings === 0 &&
      counts.payments === 0 &&
      counts.duffel_orders === 0 &&
      counts.invoices === 0;

    if (!cleanSyntheticUser) {
      assert.equal(
        resumeExistingUnpaid,
        true,
        "This E2E inbox already has transaction evidence. Run `npm run test:e2e-flight:resume` only for a preserved unpaid transaction; if its Duffel offer is expired, set E2E_TEST_EMAIL to a new authorized staging inbox and rerun `npm run test:e2e-flight`.",
      );
      assert.deepEqual(
        counts,
        { flight_bookings: 1, payments: 0, duffel_orders: 0, invoices: 1 },
        "Only one precisely bounded unpaid acceptance transaction can be resumed.",
      );
      const { data: storedBooking, error: storedBookingError } = await supabase
        .from("flight_bookings")
        .select("*")
        .eq("user_id", existingUser.id)
        .single();
      if (storedBookingError || !storedBooking) {
        throw new Error("The preserved acceptance booking could not be inspected.");
      }
      const { data: storedInvoice, error: storedInvoiceError } = await supabase
        .from("invoices")
        .select("*")
        .eq("user_id", existingUser.id)
        .single();
      if (storedInvoiceError || !storedInvoice) {
        throw new Error("The preserved acceptance invoice could not be inspected.");
      }
      assert.equal(storedBooking.invoice_id, storedInvoice.id);
      assert.equal(storedBooking.payment_status, "pending");
      assert.equal(storedBooking.booking_status, "payment_pending");
      assert.equal(storedBooking.ticket_status, "not_issued");
      assert.equal(storedBooking.duffel_order_id, null);
      assert.equal(storedBooking.booking_attempt_count, 0);
      const storedOfferExpiresAt = storedBooking.raw_offer?.expires_at;
      assert.ok(
        typeof storedOfferExpiresAt === "string" &&
          Number.isFinite(Date.parse(storedOfferExpiresAt)) &&
          Date.parse(storedOfferExpiresAt) > Date.now(),
        "Refusing to resume because the preserved Duffel offer has expired.",
      );
      assert.match(storedBooking.stripe_session_id || "", /^cs_test_[A-Za-z0-9]+$/);
      assert.equal(storedInvoice.payment_status, "pending");
      assert.equal(storedInvoice.invoice_status, "draft");
      assert.match(storedInvoice.checkout_attempt_id || "", /^[0-9a-f-]{36}$/i);
      assert.match(storedInvoice.metadata?.calculationKey || "", /^[a-f0-9]{64}$/);
      assert.equal(storedInvoice.metadata?.policyVersion, REQUIRED_POLICY_VERSION);
      assert.ok(Array.isArray(storedInvoice.metadata?.serviceIds));
      assert.equal(storedInvoice.metadata.serviceIds.length, 1);
      assert.ok(Array.isArray(storedBooking.passenger_payload));
      assert.equal(storedBooking.passenger_payload.length, 1);
      assert.ok(Array.isArray(storedBooking.ancillary_payload));
      assert.equal(storedBooking.ancillary_payload.length, 1);
      resumeTransaction = { booking: storedBooking, invoice: storedInvoice };
    } else {
      assert.equal(
        resumeExistingUnpaid,
        false,
        "No preserved unpaid transaction exists to resume.",
      );
    }

    const previousRunId = existingUser.user_metadata.e2e_run_id;
    const { data, error } = await supabase.auth.admin.updateUserById(existingUser.id, {
      password,
      email_confirm: true,
      user_metadata: {
        ...existingUser.user_metadata,
        full_name: SYNTHETIC_FULL_NAME,
        e2e_run_id: runId,
        resumed_from_run_id: previousRunId,
      },
    });
    if (error || !data.user) {
      throw new Error(`Synthetic user reset failed: ${error?.message || "missing user"}`);
    }
    testUser = data.user;
  } else {
    assert.equal(
      resumeExistingUnpaid,
      false,
      "The preserved synthetic user does not exist; refusing to create a replacement transaction.",
    );
    const { data, error } = await supabase.auth.admin.createUser({
      email: config.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: SYNTHETIC_FULL_NAME, e2e_run_id: runId },
    });
    if (error || !data.user) {
      throw new Error(`Synthetic user creation failed: ${error?.message || "missing user"}`);
    }
    testUser = data.user;
  }

  userId = testUser.id;
  userPreparedForRun = true;
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: userId,
    full_name: SYNTHETIC_FULL_NAME,
    role: "customer",
    status: "active",
  });
  if (profileError) throw new Error(`Synthetic profile setup failed: ${profileError.message}`);

  phaseState.phase = "browser-authentication";
  browser = await chromium.launch({
    executablePath: config.edgePath,
    headless: true,
    args: ["--disable-gpu", "--no-first-run"],
  });
  const context = await browser.newContext();
  const page = await context.newPage();
  diagnostics = installBrowserDiagnostics(page, {
    applicationOrigin: new URL(config.baseUrl).origin,
    sensitiveValues: [config.email, password],
  });

  await page.goto(`${config.baseUrl}/portal/login`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.waitForLoadState("networkidle", { timeout: 90_000 });
  await page.locator("#email").fill(config.email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  const authentication = await waitForBrowserAuthentication({
    page,
    baseUrl: config.baseUrl,
    expectedUserId: userId,
  });

  let selection;
  let passenger;
  let serviceIds;
  let revalidation;
  let checkoutAttemptId;
  let checkout;
  let finalPreflight;

  if (resumeTransaction) {
    phaseState.phase = "resume-existing-unpaid-transaction";
    passenger = resumeTransaction.booking.passenger_payload[0];
    serviceIds = resumeTransaction.invoice.metadata.serviceIds;
    selection = {
      offer: { id: resumeTransaction.booking.duffel_offer_id },
      service: resumeTransaction.booking.ancillary_payload[0],
    };
    revalidation = {
      body: {
        calculationKey: resumeTransaction.invoice.metadata.calculationKey,
        price: {
          policyVersion: resumeTransaction.booking.accepted_policy_version,
          finalTotalMinor: Number(resumeTransaction.booking.customer_amount_minor),
          selectedExtras: resumeTransaction.booking.customer_price_snapshot?.selectedExtras,
        },
      },
    };
    checkoutAttemptId = resumeTransaction.invoice.checkout_attempt_id;
    finalPreflight = await verifyStagingPreflight(config.baseUrl);

    const unpaidSession = await browserJson(
      page,
      `/api/payments/session?session_id=${encodeURIComponent(
        resumeTransaction.booking.stripe_session_id,
      )}`,
    );
    assert.equal(unpaidSession.status, 200, JSON.stringify(unpaidSession.body));
    assert.equal(
      unpaidSession.body?.paymentStatus,
      "unpaid",
      "The preserved Stripe test session is not safely resumable as unpaid.",
    );
    phaseState.providerMutationStarted = true;
    checkout = await browserJson(page, "/api/payments/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        offerId: selection.offer.id,
        passengers: [passenger],
        checkoutAttemptId,
        serviceIds,
        calculationKey: revalidation.body.calculationKey,
        acceptedPolicyVersion: revalidation.body.price.policyVersion,
      }),
    });
    assert.equal(checkout.status, 200, JSON.stringify(checkout.body));
    assert.equal(checkout.body?.bookingId, resumeTransaction.booking.id);
    const resumedCounts = await relatedUserCounts(supabase, userId);
    assert.deepEqual(resumedCounts, {
      flight_bookings: 1,
      payments: 0,
      duffel_orders: 0,
      invoices: 1,
    });
  } else {
    phaseState.phase = "offer-and-extra-selection";
    const departure = new Date();
    departure.setUTCDate(departure.getUTCDate() + 30);
    const search = await browserJson(page, "/api/flights/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tripType: "one_way",
        origin: "LHR",
        destination: "JFK",
        departureDate: departure.toISOString().slice(0, 10),
        adults: 1,
        children: 0,
        cabinClass: "economy",
      }),
    });
    assert.equal(search.status, 200, JSON.stringify(search.body));
    assert.equal(search.body?.live, true, "Duffel did not return a live sandbox search response.");
    assert.ok(Array.isArray(search.body?.offers) && search.body.offers.length > 0);
    selection = await selectOfferWithAncillary(page, search.body.offers);
    assert.ok(
      selection?.offer?.id && selection?.service?.id,
      "No suitable Duffel sandbox offer with an airline extra was available; checkout was not created.",
    );

    passenger = {
      passengerType: "Adult",
      title: "Mr",
      firstName: "Codex",
      middleName: "",
      lastName: "Traveller",
      gender: "Male",
      dateOfBirth: "1987-07-24",
      nationality: "United Kingdom",
      passportNumber: "TEST123456",
      passportExpiry: "2031-12-31",
      countryOfIssue: "United Kingdom",
      specialAssistance: "Wheelchair assistance requested for acceptance test",
      loyaltyAirlineIataCode: "",
      loyaltyNumber: "",
      mealPreference: "Vegetarian meal",
      contactEmail: config.email,
      contactPhone: "+442080160508",
    };
    serviceIds = [selection.service.id];

    phaseState.phase = "fare-revalidation";
    revalidation = await browserJson(page, "/api/flights/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        offerId: selection.offer.id,
        passengers: [passenger],
        serviceIds,
      }),
    });
    assert.equal(revalidation.status, 200, JSON.stringify(revalidation.body));
    assert.match(
      revalidation.body?.calculationKey || "",
      /^[a-f0-9]{64}$/,
      "Revalidation did not return an authoritative calculation key.",
    );
    assert.equal(revalidation.body?.price?.policyVersion, REQUIRED_POLICY_VERSION);
    assert.ok(Number.isInteger(revalidation.body?.price?.finalTotalMinor));
    assert.equal(revalidation.body?.price?.selectedExtras?.length, 1);
    assert.equal(revalidation.body?.price?.selectedExtras?.[0]?.id, selection.service.id);

    phaseState.phase = "last-pre-payment-safety-gate";
    finalPreflight = await verifyStagingPreflight(config.baseUrl);
    const safeCounts = await relatedUserCounts(supabase, userId);
    assert.deepEqual(
      safeCounts,
      { flight_bookings: 0, payments: 0, duffel_orders: 0, invoices: 0 },
      "Synthetic user acquired transaction rows before the controlled checkout.",
    );

    phaseState.phase = "checkout-session-create";
    checkoutAttemptId = randomUUID();
    phaseState.providerMutationStarted = true;
    checkout = await browserJson(page, "/api/payments/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        offerId: selection.offer.id,
        passengers: [passenger],
        checkoutAttemptId,
        serviceIds,
        calculationKey: revalidation.body.calculationKey,
        acceptedPolicyVersion: revalidation.body.price.policyVersion,
      }),
    });
  }

  assert.equal(checkout.status, 200, JSON.stringify(checkout.body));
  assert.ok(checkout.body?.url, "Checkout did not return a Stripe URL.");
  assert.ok(checkout.body?.bookingId, "Checkout did not return a booking ID.");

  phaseState.phase = "stripe-payment";
  await payStripeCheckout(page, checkout.body.url, config.baseUrl);
  const successUrl = new URL(page.url());
  const sessionId = successUrl.searchParams.get("session_id");
  assert.ok(sessionId?.startsWith("cs_test_"), "Stripe did not return a test Checkout Session ID.");

  let serverPaymentSession = null;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    serverPaymentSession = await browserJson(
      page,
      `/api/payments/session?session_id=${encodeURIComponent(sessionId)}`,
    );
    if (
      serverPaymentSession.status === 200 &&
      serverPaymentSession.body?.paymentStatus === "paid"
    ) {
      break;
    }
    await page.waitForTimeout(1_000);
  }
  assert.equal(serverPaymentSession?.status, 200, JSON.stringify(serverPaymentSession?.body));
  assert.equal(
    serverPaymentSession?.body?.paymentStatus,
    "paid",
    "The deployed Stripe test Checkout Session is not paid.",
  );

  const { error: acceptanceRoleError } = await supabase
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", userId);
  if (acceptanceRoleError) {
    throw new Error(`Synthetic admin role update failed: ${acceptanceRoleError.message}`);
  }
  roleElevated = true;

  phaseState.phase = "genuine-stripe-webhook";
  phaseState.webhookDeliveryAttempted = true;
  const ensuredWebhook = await browserJson(
    page,
    "/api/admin/staging-acceptance/stripe-event",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ensure", sessionId }),
    },
  );
  assert.equal(ensuredWebhook.status, 200, JSON.stringify(ensuredWebhook.body));
  assert.equal(ensuredWebhook.body?.received, true);
  assert.equal(ensuredWebhook.body?.livemode, false);
  assert.equal(ensuredWebhook.body?.paymentStatus, "paid");
  assert.match(ensuredWebhook.body?.eventId || "", /^evt_[A-Za-z0-9_]+$/);
  const genuineEvent = {
    id: ensuredWebhook.body.eventId,
    livemode: ensuredWebhook.body.livemode,
    type: "checkout.session.completed",
  };
  const initialDelivery = {
    source: ensuredWebhook.body.alreadyProcessed ? "stripe" : "controlled-fallback",
    status: ensuredWebhook.status,
    duplicate: ensuredWebhook.body.duplicate === true,
  };
  const webhookState = await waitForWebhookState(supabase, genuineEvent.id, 30_000);
  assert.ok(webhookState, "The genuine Stripe event was not recorded by staging.");
  assert.equal(
    webhookState.status,
    "processed",
    "The genuine Stripe event did not complete. No provider mutation was retried.",
  );

  phaseState.phase = "booking-evidence";
  const booking = await one(supabase, "flight_bookings", "id", checkout.body.bookingId);
  const invoice = await one(supabase, "invoices", "id", booking.invoice_id);
  const payment = await one(supabase, "payments", "flight_booking_id", booking.id);
  const orderLedger = await one(supabase, "duffel_orders", "flight_booking_id", booking.id);
  const notification = await one(supabase, "notifications", "entity_id", booking.id);
  const webhookEvent = await one(supabase, "stripe_webhook_events", "id", genuineEvent.id);
  const { data: artifacts, error: artifactsError } = await supabase
    .from("booking_artifacts")
    .select("artifact_type, status, public_reference")
    .eq("booking_id", booking.id)
    .order("artifact_type");
  if (artifactsError) throw new Error(`Booking artifact read failed: ${artifactsError.message}`);

  assert.equal(booking.payment_status, "paid");
  assert.equal(booking.booking_status, "booked");
  assert.ok(["booked", "ticketed"].includes(booking.status));
  assert.ok(["pending", "ticketed"].includes(booking.ticket_status));
  assert.ok(booking.duffel_order_id?.startsWith("ord_"));
  assert.ok(booking.booking_reference, "Booking is missing its airline booking reference.");
  assert.equal(booking.booking_attempt_count, 1, "Duffel order creation was attempted more than once.");
  assert.equal(booking.accepted_policy_version, REQUIRED_POLICY_VERSION);
  assert.match(invoice.invoice_number || "", FRIENDLY_INVOICE_PATTERN);
  assert.equal(invoice.status, "issued");
  assert.equal(invoice.payment_status, "paid");
  assert.equal(invoice.invoice_status, "issued");
  assert.ok(invoice.issued_at, "Invoice issued_at is missing.");
  assert.equal(payment.status, "paid");
  assert.equal(payment.stripe_session_id, sessionId);
  assert.match(payment.stripe_payment_intent_id || "", /^pi_[A-Za-z0-9]+$/);
  assert.equal(Number(payment.amount_minor), revalidation.body.price.finalTotalMinor);
  assert.equal(orderLedger.duffel_order_id, booking.duffel_order_id);
  assert.equal(notification.type, "flight_booking_confirmed");
  assert.equal(webhookEvent.status, "processed");
  assert.ok(
    booking.confirmation_email_sent_at,
    "Jay Mail did not accept the flight booking confirmation.",
  );
  assertSelectedPreferenceAndExtra(booking, passenger, selection.service.id);

  const expectedArtifactTypes = ["booking_confirmation", "invoice", "itinerary"];
  const ticketNumbers = Array.isArray(booking.ticket_numbers)
    ? booking.ticket_numbers.filter(Boolean)
    : [];
  if (ticketNumbers.length) expectedArtifactTypes.push("e_ticket");
  assert.deepEqual(
    artifacts.map((artifact) => artifact.artifact_type).sort(),
    expectedArtifactTypes.sort(),
  );
  assert.ok(artifacts.every((artifact) => artifact.status === "available"));

  phaseState.phase = "duffel-provider-evidence";
  const providerOrder = orderLedger.raw_order;
  assert.equal(providerOrder.id, booking.duffel_order_id);
  assert.equal(orderLedger.raw_order?.id, booking.duffel_order_id);
  assert.equal(providerOrder.booking_reference, booking.booking_reference);
  const requestedExtra = selection.service;
  const providerServices = Array.isArray(providerOrder.services) ? providerOrder.services : [];
  const confirmedExtra = providerServices.find((service) =>
    service?.type === requestedExtra.type &&
    String(service?.total_currency || "").toUpperCase() === String(requestedExtra.total_currency || "").toUpperCase() &&
    Number(service?.total_amount) === Number(requestedExtra.total_amount) &&
    Array.isArray(service?.passenger_ids) &&
    Array.isArray(requestedExtra.passenger_ids) &&
    service.passenger_ids.length === requestedExtra.passenger_ids.length &&
    service.passenger_ids.every((id) => requestedExtra.passenger_ids.includes(id)) &&
    Array.isArray(service?.segment_ids) &&
    Array.isArray(requestedExtra.segment_ids) &&
    service.segment_ids.length === requestedExtra.segment_ids.length &&
    service.segment_ids.every((id) => requestedExtra.segment_ids.includes(id))
  );
  assert.ok(
    confirmedExtra,
    `The Duffel sandbox order does not contain the selected extra by provider semantics. ` +
      `Requested: ${JSON.stringify({ type: requestedExtra.type, total_amount: requestedExtra.total_amount, total_currency: requestedExtra.total_currency, passenger_ids: requestedExtra.passenger_ids, segment_ids: requestedExtra.segment_ids })}. ` +
      `Returned service count: ${providerServices.length}.`,
  );

  phaseState.phase = "portal-and-artifacts";
  await page.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.getByText("Booking confirmed").waitFor({ timeout: 60_000 });
  await page.getByText(booking.booking_reference, { exact: true }).waitFor();

  await page.goto(`${config.baseUrl}/portal/bookings`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.getByRole("heading", { name: "My flight bookings" }).waitFor();
  await page.getByText(booking.booking_reference, { exact: true }).waitFor();
  await page.getByText("Payment: paid", { exact: true }).waitFor();
  await page.getByText("Booking: booked", { exact: true }).waitFor();

  await page.goto(`${config.baseUrl}/portal/bookings/${booking.id}`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.getByText(booking.booking_reference, { exact: true }).waitFor();
  await page.getByText(invoice.invoice_number, { exact: true }).waitFor();
  await page.getByText(`Meal: ${passenger.mealPreference} · requested, not guaranteed`).waitFor();
  await page
    .getByText(`Assistance: ${passenger.specialAssistance} · requested, not guaranteed`)
    .waitFor();
  await page.getByRole("heading", { name: "Selected airline extras" }).waitFor();

  const itinerary = await page.evaluate(async (bookingId) => {
    const response = await fetch(`/api/bookings/${bookingId}/itinerary`);
    return {
      status: response.status,
      disposition: response.headers.get("content-disposition"),
      text: await response.text(),
    };
  }, booking.id);
  assert.equal(itinerary.status, 200);
  assert.match(itinerary.disposition || "", /attachment/i);
  assert.match(itinerary.text, new RegExp(booking.booking_reference));
  assert.match(itinerary.text, new RegExp(passenger.mealPreference));
  assert.doesNotMatch(itinerary.text, /Amount paid|Supplier|Markup/i);

  const invoiceDownload = await page.evaluate(async (bookingId) => {
    const response = await fetch(`/api/bookings/${bookingId}/invoice`);
    return {
      status: response.status,
      disposition: response.headers.get("content-disposition"),
      text: await response.text(),
    };
  }, booking.id);
  assert.equal(invoiceDownload.status, 200);
  assert.match(invoiceDownload.disposition || "", /attachment/i);
  assert.match(invoiceDownload.text, new RegExp(invoice.invoice_number));
  assert.match(invoiceDownload.text, /Payment status: paid/i);
assert.doesNotMatch(
  invoiceDownload.text,
  /(?:^|\r?\n)\s*(?:Supplier\s+(?:cost|total|amount)|Markup|Margin)\s*:/im,
  "Customer invoice exposes internal supplier or margin information.",
);
  const eTicket = await page.evaluate(async (bookingId) => {
    const response = await fetch(`/api/bookings/${bookingId}/e-ticket`);
    return { status: response.status, text: await response.text() };
  }, booking.id);
  if (ticketNumbers.length) {
    assert.equal(booking.ticket_status, "ticketed");
    assert.equal(eTicket.status, 200);
    for (const ticketNumber of ticketNumbers) {
      assert.match(eTicket.text, new RegExp(ticketNumber));
    }
    await page.getByRole("link", { name: "Download e-ticket" }).waitFor();
  } else {
    assert.equal(booking.ticket_status, "pending");
    assert.equal(eTicket.status, 409);
    assert.match(eTicket.text, /not been issued/i);
    assert.equal(await page.getByRole("link", { name: "Download e-ticket" }).count(), 0);
  }

  phaseState.phase = "admin-view";
  await page.goto(`${config.baseUrl}/admin/flight-bookings/${booking.id}`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.getByRole("heading", { name: "Flight booking" }).waitFor();
  await page.getByText(booking.duffel_order_id, { exact: true }).waitFor();
  await page.getByText(sessionId, { exact: true }).waitFor();
  await page.getByText(invoice.invoice_number, { exact: true }).waitFor();
  await page.getByText("Payment state", { exact: true }).waitFor();
  await page.getByText("Booking state", { exact: true }).waitFor();
  await page.getByText("Ticket state", { exact: true }).waitFor();

  phaseState.phase = "webhook-replay";
  const beforeReplay = await bookingReplayCounts(
    supabase,
    booking,
    checkoutAttemptId,
    genuineEvent.id,
  );
  phaseState.replayAttempted = true;
  const replay = await browserJson(
    page,
    "/api/admin/staging-acceptance/stripe-event",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "replay", sessionId }),
    },
  );
  assert.equal(replay.status, 200, JSON.stringify(replay.body));
  assert.equal(replay.body?.duplicate, true, "Webhook replay was not recognized as a duplicate.");
  await delay(3_000);
  const afterReplay = await bookingReplayCounts(
    supabase,
    booking,
    checkoutAttemptId,
    genuineEvent.id,
  );
  assert.deepEqual(afterReplay, beforeReplay, "Webhook replay changed persisted row counts.");
  assert.deepEqual(afterReplay, {
    bookings: 1,
    invoices: 1,
    payments: 1,
    orders: 1,
    notifications: 1,
    artifacts: expectedArtifactTypes.length,
    webhookEvents: 1,
  });

  phaseState.phase = "browser-diagnostics";
  const unexpectedFirstPartyResponses = diagnostics.errorResponses.filter(
    (entry) =>
      entry.firstParty &&
      !(entry.status === 409 && entry.url.endsWith(`/api/bookings/${booking.id}/e-ticket`)),
  );
  const unexpectedFirstPartyFailures = diagnostics.requestFailures.filter(
    (entry) => entry.firstParty && entry.error !== "net::ERR_ABORTED",
  );
const actionableConsoleErrors = diagnostics.consoleErrors.filter(
  (message) =>
    !/^Failed to load resource: the server responded with a status of 404 \(\)$/i.test(
      String(message).trim(),
    ),
);

// Chromium/Stripe may emit an unattributed generic 404 console message.
// Real first-party HTTP failures are still enforced below.
assert.deepEqual(
  actionableConsoleErrors,
  [],
  "Browser console errors were detected.",
);

assert.deepEqual(
  diagnostics.pageErrors,
  [],
  "Browser page errors were detected.",
);
  assert.deepEqual(
    unexpectedFirstPartyResponses,
    [],
    "Unexpected first-party HTTP errors were detected.",
  );
  assert.deepEqual(
    unexpectedFirstPartyFailures,
    [],
    "Unexpected first-party request failures were detected.",
  );

  acceptanceComplete = true;
  acceptanceResult = {
        ok: true,
        runId,
        acceptanceStartedAt,
        completedAt: new Date().toISOString(),
        target: {
          url: config.baseUrl,
          vercelProjectId: REQUIRED_VERCEL_PROJECT_ID,
          supabaseRef: REQUIRED_SUPABASE_REF,
        },
        preflight,
        finalPreflight,
        authentication,
        resumedExistingUnpaid: Boolean(resumeTransaction),
        testModes: {
          stripeCheckout: !genuineEvent.livemode,
          stripeEvent: !genuineEvent.livemode,
          duffelToken: "test",
        },
        stripe: {
          checkoutSessionId: sessionId,
          paymentIntentId: payment.stripe_payment_intent_id,
          paymentStatus: serverPaymentSession.body.paymentStatus,
          amountMinor: Number(payment.amount_minor),
          currency: booking.currency,
        },
        booking: {
          id: booking.id,
          legacyStatus: booking.status,
          paymentStatus: booking.payment_status,
          bookingStatus: booking.booking_status,
          ticketStatus: booking.ticket_status,
          duffelOrderId: booking.duffel_order_id,
          bookingReference: booking.booking_reference,
          ticketNumbers,
          bookingAttemptCount: booking.booking_attempt_count,
          friendlyInvoiceNumber: invoice.invoice_number,
          invoiceStatus: invoice.invoice_status,
          acceptedPolicyVersion: booking.accepted_policy_version,
          selectedExtra: {
            id: selection.service.id,
            type: selection.service.type || "airline_service",
          },
          preferences: {
            meal: passenger.mealPreference,
            assistance: passenger.specialAssistance,
            status: "requested_not_guaranteed",
          },
        },
        artifacts: expectedArtifactTypes,
        webhook: {
          eventId: genuineEvent.id,
          status: webhookEvent.status,
          initialDelivery,
          replayRecognized: replay.body.duplicate,
          countsBeforeReplay: beforeReplay,
          countsAfterReplay: afterReplay,
        },
        views: {
          confirmation: "passed",
          portalList: "passed",
          portalDetail: "passed",
          adminDetail: "passed",
          itineraryDownload: "passed",
          invoiceDownload: "passed",
          eTicket: ticketNumbers.length ? "genuine ticket numbers verified" : "correctly unavailable",
        },
        jayMail: {
          stagingConfigured: true,
          bookingConfirmationAccepted: true,
          confirmationTimestamp: booking.confirmation_email_sent_at,
          expectedInboxEvents: [
            "payment.received",
            "invoice.created",
            "flight.booked",
            ...(ticketNumbers.length ? ["status.updated"] : []),
          ],
        },
        diagnostics: {
          consoleErrors: diagnostics.consoleErrors,
          pageErrors: diagnostics.pageErrors,
          firstPartyRequestFailures: unexpectedFirstPartyFailures,
          firstPartyErrorResponses: unexpectedFirstPartyResponses,
          externalRequestFailureCount: diagnostics.requestFailures.filter(
            (entry) => !entry.firstParty,
          ).length,
          consoleWarningCount: diagnostics.consoleWarnings.length,
          authProbeResponses: diagnostics.authResponses.length,
        },
      };
} catch (error) {
  failure = error;
} finally {
  if (roleElevated && userId) {
    const { error } = await supabase
      .from("profiles")
      .update({ role: "customer" })
      .eq("id", userId);
    if (error && !failure) failure = new Error(`Unable to restore customer role: ${error.message}`);
  }

  await browser?.close().catch(() => {});

  if (!acceptanceComplete && userPreparedForRun && userId) {
    cleanup.attempted = true;
    try {
      const { data, error } = await supabase.auth.admin.getUserById(userId);
      if (error || !data.user) throw new Error(error?.message || "synthetic user missing");
      const markedForCurrentRun =
        data.user.user_metadata?.e2e_run_id === runId &&
        data.user.user_metadata?.full_name === SYNTHETIC_FULL_NAME;
      if (!markedForCurrentRun) {
        cleanup.preservedReason = "current e2e_run_id marker did not match";
      } else {
        const counts = await relatedUserCounts(supabase, userId);
        if (
          counts.flight_bookings === 0 &&
          counts.payments === 0 &&
          counts.duffel_orders === 0 &&
          counts.invoices === 0
        ) {
          const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
          if (deleteError) throw new Error(deleteError.message);
          cleanup.removed = true;
        } else {
          cleanup.preservedReason = "transaction evidence exists";
        }
      }
    } catch (cleanupError) {
      cleanup.preservedReason = `cleanup could not be proven safe: ${sanitizeBrowserDiagnostic(
        cleanupError instanceof Error ? cleanupError.message : cleanupError,
      )}`;
    }
  }
}

if (failure) {
  console.error(
    JSON.stringify(
      {
        ok: false,
        runId,
        phase: phaseState.phase,
        providerMutationStarted: phaseState.providerMutationStarted,
        paymentSubmitAttempted: phaseState.paymentSubmitAttempted,
        webhookDeliveryAttempted: phaseState.webhookDeliveryAttempted,
        replayAttempted: phaseState.replayAttempted,
        error: sanitizeBrowserDiagnostic(failure instanceof Error ? failure.message : failure, [
          config.email,
          password,
        ]),
        cleanup,
        diagnostics: diagnostics
          ? {
              consoleErrors: diagnostics.consoleErrors,
              pageErrors: diagnostics.pageErrors,
              requestFailures: diagnostics.requestFailures,
              errorResponses: diagnostics.errorResponses,
            }
          : null,
      },
      null,
      2,
    ),
  );
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(acceptanceResult, null, 2));
}
