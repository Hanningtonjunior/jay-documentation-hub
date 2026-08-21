import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDuffelOffer, updateDuffelOfferPassenger } from "@/lib/duffel";
import {
  buildDuffelPassengers,
  checkoutPassengerSchema,
  summarizeItinerary,
} from "@/lib/flight-bookings";
import { minorToAmount } from "@/lib/flight-money";
import {
  calculateAuthoritativeFlightPrice,
  FLIGHT_CHECKOUT_POLICY_VERSION,
} from "@/lib/flight-pricing";
import { rateLimit } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const paymentSchema = z.object({
  checkoutAttemptId: z.string().uuid(),
  offerId: z.string().regex(/^off_[A-Za-z0-9]+$/),
  passengers: z.array(checkoutPassengerSchema).min(1).max(9),
  serviceIds: z.array(z.string().regex(/^(?:ase|aso|ser)_[A-Za-z0-9]+$/)).max(30).default([]),
  calculationKey: z.string().regex(/^[a-f0-9]{64}$/),
  acceptedPolicyVersion: z.literal(FLIGHT_CHECKOUT_POLICY_VERSION),
});

function preferences(passengers: z.infer<typeof checkoutPassengerSchema>[]) {
  return passengers.map((passenger, passengerIndex) => ({
    passengerIndex,
    meal: passenger.mealPreference
      ? { value: passenger.mealPreference, status: "requested_not_guaranteed" }
      : { value: null, status: "not_requested" },
    specialAssistance: passenger.specialAssistance
      ? { value: passenger.specialAssistance, status: "requested_not_guaranteed" }
      : { value: null, status: "not_requested" },
    loyalty: passenger.loyaltyAirlineIataCode && passenger.loyaltyNumber
      ? {
          airlineIataCode: passenger.loyaltyAirlineIataCode.toUpperCase(),
          accountNumber: passenger.loyaltyNumber,
          status: "sent_to_duffel",
        }
      : { airlineIataCode: null, accountNumber: null, status: "not_requested" },
  }));
}

export async function POST(request: NextRequest) {
  try {
    if (!hasValidOrigin(request)) {
      return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
    }
    const user = await requireUser();
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!rateLimit(`payment:${ip}:${user.id}`).ok) {
      return NextResponse.json({ message: "Too many requests." }, { status: 429 });
    }

    const parsed = paymentSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ message: "Review the fare, traveller details and policy acceptance." }, { status: 400 });
    }
    if (!stripe) return NextResponse.json({ message: "Secure payment is temporarily unavailable." }, { status: 503 });

    const {
      checkoutAttemptId,
      offerId,
      passengers,
      serviceIds,
      calculationKey,
      acceptedPolicyVersion,
    } = parsed.data;
    const supabase = createSupabaseAdminClient();
    const { data: storedOffer, error: offerReadError } = await supabase
      .from("duffel_offers")
      .select("*")
      .eq("duffel_offer_id", offerId)
      .maybeSingle();
    if (offerReadError) throw new Error("selected_offer_read_failed");
    if (!storedOffer) return NextResponse.json({ message: "The selected fare is no longer available." }, { status: 404 });

    let offer = await getDuffelOffer(offerId, true);
    if (offer.id !== offerId) throw new Error("offer_identity_mismatch");
    if (typeof offer.expires_at === "string" && Date.parse(offer.expires_at) <= Date.now()) {
      return NextResponse.json({ message: "This fare has expired. Search again." }, { status: 409 });
    }

    const mappedPassengers = buildDuffelPassengers(offer, passengers);
    const loyaltyUpdates = mappedPassengers.filter((passenger) =>
      Array.isArray(passenger.loyalty_programme_accounts) &&
      passenger.loyalty_programme_accounts.length > 0
    );
    if (loyaltyUpdates.length) {
      await Promise.all(loyaltyUpdates.map((passenger) =>
        updateDuffelOfferPassenger(offerId, passenger.id, {
          loyalty_programme_accounts: passenger.loyalty_programme_accounts,
        })
      ));
      offer = await getDuffelOffer(offerId, true);
      buildDuffelPassengers(offer, passengers);
    }

    const calculation = calculateAuthoritativeFlightPrice(offer, serviceIds);
    if (calculation.calculationKey !== calculationKey) {
      return NextResponse.json(
        { message: "The final price or fare terms changed. Review the updated total before payment." },
        { status: 409 },
      );
    }

    const currency = calculation.currency;
    const supplierAmount = minorToAmount(calculation.internalSnapshot.supplierTotalMinor, currency);
    const customerAmount = minorToAmount(calculation.internalSnapshot.customerTotalMinor, currency);
    const markupAmount = minorToAmount(calculation.internalSnapshot.markupMinor, currency);
    const itinerary = summarizeItinerary(offer);
    const customerEmail = user.email || passengers[0].contactEmail;
    const description = `${itinerary.airline || "Flight"} booking`;
    const acceptedAt = new Date().toISOString();
    const preferencePayload = preferences(passengers);

    const { error: offerUpdateError } = await supabase
      .from("duffel_offers")
      .update({
        airline: itinerary.airline,
        total_amount: minorToAmount(calculation.internalSnapshot.supplierOfferMinor, currency),
        currency,
        raw_offer: offer,
        expires_at: calculation.expiresAt,
      })
      .eq("id", storedOffer.id);
    if (offerUpdateError) throw new Error("selected_offer_refresh_failed");

    const { data: existingInvoice, error: invoiceReadError } = await supabase
      .from("invoices")
      .select("*")
      .eq("user_id", user.id)
      .eq("checkout_attempt_id", checkoutAttemptId)
      .maybeSingle();
    if (invoiceReadError) throw new Error("checkout_resume_failed");

    let invoice = existingInvoice;
    if (invoice && (
      invoice.metadata?.calculationKey !== calculationKey ||
      Number(invoice.customer_amount_minor) !== calculation.internalSnapshot.customerTotalMinor ||
      String(invoice.currency).toUpperCase() !== currency
    )) {
      return NextResponse.json({ message: "This checkout attempt no longer matches the confirmed total." }, { status: 409 });
    }

    if (!invoice) {
      const created = await supabase
        .from("invoices")
        .insert({
          user_id: user.id,
          email: customerEmail,
          description,
          amount: customerAmount,
          currency: currency.toLowerCase(),
          status: "open",
          payment_status: "pending",
          invoice_status: "draft",
          supplier_amount: supplierAmount,
          customer_amount: customerAmount,
          customer_amount_minor: calculation.internalSnapshot.customerTotalMinor,
          markup_amount: markupAmount,
          checkout_attempt_id: checkoutAttemptId,
          metadata: {
            offerId,
            type: "flight_booking",
            calculationKey,
            serviceIds: calculation.internalSnapshot.serviceIds,
            priceSnapshot: calculation.internalSnapshot,
            customerPriceSnapshot: calculation.customerSnapshot,
            policyVersion: acceptedPolicyVersion,
            policyAcceptedAt: acceptedAt,
          },
        })
        .select("*")
        .single();
      if (created.error || !created.data) throw new Error("invoice_create_failed");
      invoice = created.data;
    }

    const { data: existingBooking, error: bookingReadError } = await supabase
      .from("flight_bookings")
      .select("*")
      .eq("invoice_id", invoice.id)
      .maybeSingle();
    if (bookingReadError) throw new Error("booking_resume_failed");

    let booking = existingBooking;
    if (booking && (
      booking.duffel_offer_id !== offerId ||
      Number(booking.customer_amount_minor) !== calculation.internalSnapshot.customerTotalMinor ||
      String(booking.currency).toUpperCase() !== currency ||
      booking.price_snapshot?.customerTotalMinor !== calculation.internalSnapshot.customerTotalMinor
    )) {
      return NextResponse.json({ message: "Traveller or fare details changed. Review checkout again." }, { status: 409 });
    }

    if (!booking) {
      const created = await supabase
        .from("flight_bookings")
        .insert({
          user_id: user.id,
          invoice_id: invoice.id,
          customer_email: customerEmail,
          duffel_offer_id: offerId,
          airline: itinerary.airline,
          origin: itinerary.origin,
          destination: itinerary.destination,
          departure: itinerary.departure,
          arrival: itinerary.arrival,
          flight_numbers: itinerary.flightNumbers,
          operating_carriers: itinerary.operatingCarriers,
          passenger_payload: passengers,
          preference_payload: preferencePayload,
          supplier_amount: supplierAmount,
          customer_amount: customerAmount,
          customer_amount_minor: calculation.internalSnapshot.customerTotalMinor,
          markup_amount: markupAmount,
          currency,
          status: "payment_pending",
          payment_status: "pending",
          booking_status: "payment_pending",
          ticket_status: "not_issued",
          raw_offer: offer,
          ancillary_payload: calculation.selectedServices,
          price_snapshot: calculation.internalSnapshot,
          customer_price_snapshot: calculation.customerSnapshot,
          fare_condition_snapshot: calculation.fareConditionSnapshot,
          accepted_policy_version: acceptedPolicyVersion,
          accepted_policy_at: acceptedAt,
        })
        .select("*")
        .single();
      if (created.error || !created.data) throw new Error("flight_booking_create_failed");
      booking = created.data;
    }

    let session;
    if (booking.stripe_session_id) {
      session = await stripe.checkout.sessions.retrieve(booking.stripe_session_id);
      if (session.payment_status === "paid") {
        return NextResponse.json({
          url: siteUrl(`/payment/success?session_id=${session.id}`),
          bookingId: booking.id,
        });
      }
      if (!session.url) {
        return NextResponse.json({ message: "This checkout session expired. Review checkout again." }, { status: 409 });
      }
    } else {
      session = await stripe.checkout.sessions.create(
        {
          mode: "payment",
          customer_email: customerEmail,
          client_reference_id: booking.id,
          line_items: [{
            price_data: {
              currency: currency.toLowerCase(),
              product_data: { name: description },
              unit_amount: calculation.internalSnapshot.customerTotalMinor,
            },
            quantity: 1,
          }],
          metadata: {
            invoiceId: invoice.id,
            bookingId: booking.id,
            offerId,
            userId: user.id,
            type: "flight_booking",
            calculationKey,
            policyVersion: acceptedPolicyVersion,
          },
          payment_intent_data: {
            metadata: {
              invoiceId: invoice.id,
              bookingId: booking.id,
              offerId,
              type: "flight_booking",
              calculationKey,
            },
          },
          success_url: siteUrl("/payment/success?session_id={CHECKOUT_SESSION_ID}"),
          cancel_url: siteUrl("/checkout?payment=cancelled"),
        },
        { idempotencyKey: `flight-checkout-${invoice.id}` },
      );

      const [invoiceUpdate, bookingUpdate] = await Promise.all([
        supabase.from("invoices").update({ stripe_checkout_session_id: session.id }).eq("id", invoice.id),
        supabase.from("flight_bookings").update({ stripe_session_id: session.id }).eq("id", booking.id),
      ]);
      if (invoiceUpdate.error || bookingUpdate.error) throw new Error("stripe_session_persistence_failed");
    }

    if (!session.url) throw new Error("stripe_checkout_url_missing");
    return NextResponse.json({ url: session.url, bookingId: booking.id });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "Unauthorized";
    console.error("Flight checkout failed", {
      code: unauthorized ? "unauthorized" : "checkout_failed",
    });
    return NextResponse.json(
      { message: unauthorized ? "Authentication required." : "Unable to start secure payment. Review the fare and try again." },
      { status: unauthorized ? 401 : 500 },
    );
  }
}
