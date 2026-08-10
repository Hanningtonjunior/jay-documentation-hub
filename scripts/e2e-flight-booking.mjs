import assert from "node:assert/strict";
import { createRequire } from "node:module";
import process from "node:process";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { createClient } = require("@supabase/supabase-js");
const Stripe = require("stripe");

const baseUrl = process.env.E2E_BASE_URL || "http://localhost:3000";
const edgePath =
  process.env.E2E_BROWSER_PATH ||
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

function requireTestConfiguration() {
  const required = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "DUFFEL_ACCESS_TOKEN",
  ];
  for (const key of required) {
    if (!process.env[key]?.trim()) throw new Error(`${key} is required.`);
  }
  if (!process.env.STRIPE_SECRET_KEY.startsWith("sk_test_")) {
    throw new Error("Refusing E2E run because Stripe is not in test mode.");
  }
  if (!process.env.DUFFEL_ACCESS_TOKEN.toLowerCase().includes("test")) {
    throw new Error("Refusing E2E run because Duffel is not in test mode.");
  }
  if (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_live_")) {
    throw new Error("Refusing E2E run because the browser Stripe key is live-mode.");
  }
  const jayMailKeys = [
    "JAY_MAIL_API_URL",
    "JAY_MAIL_API_KEY",
    "JAY_MAIL_TEMPLATE_FLIGHT_BOOKED",
    "JAY_MAIL_TEMPLATE_PAYMENT_RECEIVED",
    "JAY_MAIL_TEMPLATE_INVOICE_CREATED",
  ];
  return { missingJayMail: jayMailKeys.filter((key) => !process.env[key]?.trim()) };
}

async function fillInAnyFrame(page, selectors, value) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    for (const frame of page.frames()) {
      for (const selector of selectors) {
        const input = frame.locator(selector).first();
        if (await input.isVisible().catch(() => false)) {
          await input.fill(value);
          return;
        }
      }
    }
    await page.waitForTimeout(500);
  }
  throw new Error(`Stripe field was not found: ${selectors.join(", ")}`);
}

async function selectCountryIfPresent(page) {
  for (const frame of page.frames()) {
    const select = frame.locator('select[name="billingCountry"], select[autocomplete="country"]').first();
    if (await select.isVisible().catch(() => false)) {
      await select.selectOption("GB");
      return;
    }
  }
}

async function payStripeCheckout(page, checkoutUrl) {
  await page.goto(checkoutUrl, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await fillInAnyFrame(
    page,
    ['input[name="cardNumber"]', 'input[autocomplete="cc-number"]'],
    "4242424242424242",
  );
  await fillInAnyFrame(
    page,
    ['input[name="cardExpiry"]', 'input[autocomplete="cc-exp"]'],
    "1234",
  );
  await fillInAnyFrame(
    page,
    ['input[name="cardCvc"]', 'input[autocomplete="cc-csc"]'],
    "123",
  );

  for (const frame of page.frames()) {
    const name = frame.locator('input[name="billingName"], input[autocomplete="cc-name"]').first();
    if (await name.isVisible().catch(() => false)) {
      await name.fill("Codex Test Traveller");
      break;
    }
  }
  await selectCountryIfPresent(page);
  for (const frame of page.frames()) {
    const postal = frame.locator('input[name="billingPostalCode"], input[autocomplete="postal-code"]').first();
    if (await postal.isVisible().catch(() => false)) {
      await postal.fill("SW1A 1AA");
      break;
    }
  }

  const submit = page.locator('button[type="submit"]').filter({ hasText: /pay|book/i }).last();
  await submit.click({ timeout: 30_000 });
  await page.waitForURL(`${baseUrl}/payment/success**`, { timeout: 120_000 });
}

async function one(table, column, value) {
  const { data, error } = await supabase.from(table).select("*").eq(column, value).single();
  if (error) throw new Error(`${table} read failed: ${error.message}`);
  return data;
}

const { missingJayMail } = requireTestConfiguration();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const email = `codex-flight-e2e-${runId}@example.com`;
const password = `Codex-E2E-${crypto.randomUUID()}!`;
let browser;

try {
  const requiredTables = ["profiles", "duffel_quotes", "duffel_offers", "invoices", "flight_bookings", "duffel_orders", "payments", "payment_history", "notifications", "stripe_webhook_events", "audit_logs"];
  const tableChecks = await Promise.all(requiredTables.map(async (table) => {
    const { error } = await supabase.from(table).select("id").limit(1);
    return error ? { table, code: error.code || "unknown" } : null;
  }));
  const missingTables = tableChecks.filter(Boolean);
  if (missingTables.length || missingJayMail.length) {
    const projectHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host;
    throw new Error(
      [
        missingTables.length ? `Supabase preflight failed for ${projectHost}: ${missingTables.map((item) => `public.${item.table} (${item.code})`).join(", ")}. Apply the base schema and every migration in chronological order to the project configured in .env.local.` : "",
        missingJayMail.length ? `Jay Mail preflight is missing: ${missingJayMail.join(", ")}.` : "",
      ].filter(Boolean).join(" "),
    );
  }

  const { data: createdUser, error: userError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Codex Test Traveller", e2e_run_id: runId },
  });
  if (userError || !createdUser.user) {
    throw new Error(`Test user creation failed: ${userError?.message || "missing user"}`);
  }
  const userId = createdUser.user.id;
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: userId,
    full_name: "Codex Test Traveller",
    role: "customer",
  });
  if (profileError) throw new Error(`Test profile setup failed: ${profileError.message}`);

  browser = await chromium.launch({
    executablePath: edgePath,
    headless: true,
    args: ["--disable-gpu", "--no-first-run"],
  });
  const context = await browser.newContext();
  const page = await context.newPage();
  const browserErrors = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));

  await page.goto(`${baseUrl}/portal/login`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(`${baseUrl}/portal**`, { timeout: 90_000 });

  const departure = new Date();
  departure.setUTCDate(departure.getUTCDate() + 30);
  const search = await page.evaluate(async (departureDate) => {
    const response = await fetch("/api/flights/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tripType: "one_way",
        origin: "LHR",
        destination: "JFK",
        departureDate,
        adults: 1,
        children: 0,
        cabinClass: "economy",
      }),
    });
    return { status: response.status, body: await response.json() };
  }, departure.toISOString().slice(0, 10));
  assert.equal(search.status, 200, JSON.stringify(search.body));
  const offer = search.body.offers?.find(
    (candidate) =>
      !candidate.partial &&
      candidate.passengers?.length === 1 &&
      !candidate.passenger_identity_documents_required,
  );
  assert.ok(offer?.id, "No suitable complete Duffel test offer was returned.");

  const passenger = {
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
    knownTravellerNumber: "",
    frequentFlyerProgramme: "",
    frequentFlyerNumber: "",
    specialAssistance: [],
    mealPreference: "Standard",
    emergencyContactName: "Test Contact",
    emergencyContactPhone: "+442080160509",
    contactEmail: email,
    contactPhone: "+442080160508",
  };
  const checkoutAttemptId = crypto.randomUUID();
  const checkout = await page.evaluate(
    async ({ offerId, passengers, attemptId }) => {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          passengers,
          checkoutAttemptId: attemptId,
        }),
      });
      return { status: response.status, body: await response.json() };
    },
    { offerId: offer.id, passengers: [passenger], attemptId: checkoutAttemptId },
  );
  assert.equal(checkout.status, 200, JSON.stringify(checkout.body));
  assert.ok(checkout.body.url, "Checkout did not return a Stripe URL.");
  assert.ok(checkout.body.bookingId, "Checkout did not return a booking ID.");

  await payStripeCheckout(page, checkout.body.url);
  const currentUrl = new URL(page.url());
  const sessionId = currentUrl.searchParams.get("session_id");
  assert.ok(sessionId?.startsWith("cs_test_"), "Stripe did not return a test Checkout Session ID.");

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  assert.equal(session.payment_status, "paid", "Stripe test Checkout Session is not paid.");
  assert.equal(session.metadata?.bookingId, checkout.body.bookingId);

  const event = {
    id: `evt_jay_e2e_${runId.replace(/[^A-Za-z0-9]/g, "")}`,
    object: "event",
    api_version: "2024-06-20",
    created: Math.floor(Date.now() / 1000),
    data: { object: JSON.parse(JSON.stringify(session)) },
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    type: "checkout.session.completed",
  };
  const payload = JSON.stringify(event);
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: process.env.STRIPE_WEBHOOK_SECRET,
  });
  const deliver = () =>
    fetch(`${baseUrl}/api/stripe/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "stripe-signature": signature },
      body: payload,
      signal: AbortSignal.timeout(120_000),
    });

  const firstWebhook = await deliver();
  const firstWebhookBody = await firstWebhook.json();
  assert.equal(firstWebhook.status, 200, JSON.stringify(firstWebhookBody));
  assert.equal(firstWebhookBody.received, true);

  const replayWebhook = await deliver();
  const replayWebhookBody = await replayWebhook.json();
  assert.equal(replayWebhook.status, 200, JSON.stringify(replayWebhookBody));
  assert.equal(replayWebhookBody.duplicate, true, "Webhook replay was not recognized as a duplicate.");

  const booking = await one("flight_bookings", "id", checkout.body.bookingId);
  const invoice = await one("invoices", "id", booking.invoice_id);
  const payment = await one("payments", "flight_booking_id", booking.id);
  const order = await one("duffel_orders", "flight_booking_id", booking.id);
  const notification = await one("notifications", "entity_id", booking.id);
  const webhookEvent = await one("stripe_webhook_events", "id", event.id);
  assert.ok(["booked", "ticketed"].includes(booking.status), `Unexpected booking status: ${booking.status}`);
  assert.ok(booking.duffel_order_id?.startsWith("ord_"), "Booking is missing its Duffel order ID.");
  assert.ok(booking.booking_reference, "Booking is missing its airline booking reference.");
  assert.equal(invoice.status, booking.status);
  assert.equal(payment.status, "paid");
  assert.equal(payment.stripe_session_id, sessionId);
  assert.equal(order.duffel_order_id, booking.duffel_order_id);
  assert.equal(notification.type, "flight_booking_confirmed");
  assert.equal(webhookEvent.status, "processed");
  assert.ok(booking.confirmation_email_sent_at, "Jay Mail booking confirmation was not accepted.");

  await page.reload({ waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.getByText("Booking confirmed").waitFor({ timeout: 60_000 });
  await page.getByText(booking.booking_reference, { exact: true }).waitFor();

  await page.goto(`${baseUrl}/portal/bookings`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.getByRole("heading", { name: "My flight bookings" }).waitFor();
  await page.getByText(booking.booking_reference, { exact: true }).waitFor();

  await page.goto(`${baseUrl}/portal/bookings/${booking.id}`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.getByText(booking.booking_reference, { exact: true }).waitFor();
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

  const { error: roleError } = await supabase
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", userId);
  if (roleError) throw new Error(`Test admin role update failed: ${roleError.message}`);
  await page.goto(`${baseUrl}/admin/flight-bookings/${booking.id}`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.getByRole("heading", { name: "Flight booking" }).waitFor();
  await page.getByText(booking.duffel_order_id, { exact: true }).waitFor();
  await page.getByText(sessionId, { exact: true }).waitFor();

  const { count: orderCount, error: orderCountError } = await supabase
    .from("duffel_orders")
    .select("id", { count: "exact", head: true })
    .eq("flight_booking_id", booking.id);
  if (orderCountError) throw new Error(`Duffel order count failed: ${orderCountError.message}`);
  assert.equal(orderCount, 1, "Webhook replay created a duplicate Duffel order record.");

  console.log(
    JSON.stringify(
      {
        ok: true,
        runId,
        testModes: { stripe: true, duffel: true },
        stripe: {
          checkoutSessionId: sessionId,
          paymentIntentId: payment.stripe_payment_intent_id,
          paymentStatus: session.payment_status,
        },
        booking: {
          id: booking.id,
          status: booking.status,
          invoiceStatus: invoice.status,
          paymentLedgerStatus: payment.status,
          duffelOrderId: booking.duffel_order_id,
          bookingReference: booking.booking_reference,
          ticketNumbers: booking.ticket_numbers,
          duplicateOrderRows: orderCount,
        },
        webhook: {
          eventId: event.id,
          status: webhookEvent.status,
          replayRecognized: replayWebhookBody.duplicate,
        },
        views: {
          confirmation: "passed",
          portalList: "passed",
          portalDetail: "passed",
          itineraryDownload: "passed",
          adminDetail: "passed",
        },
        jayMail: {
          configured: true,
          confirmationAccepted: true,
          confirmationTimestamp: booking.confirmation_email_sent_at,
        },
        browserErrors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
}
