import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDuffelOffer } from "@/lib/duffel";
import { sendInvoiceEmail } from "@/lib/email";
import {
  buildDuffelPassengers,
  calculateFlightPrice,
  checkoutPassengerSchema,
  FlightBookingError,
  stripeMinorAmount,
  summarizeItinerary,
} from "@/lib/flight-bookings";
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
  serviceIds: z.array(z.string().regex(/^ase_[A-Za-z0-9]+$/)).max(30).default([]),
});

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "Unable to start payment.";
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
      return NextResponse.json(
        { message: "Passenger or offer details are invalid.", errors: parsed.error.flatten() },
        { status: 400 },
      );
    }
    if (!stripe) {
      return NextResponse.json({ message: "Stripe is not configured." }, { status: 503 });
    }

    const { checkoutAttemptId, offerId, passengers, serviceIds } = parsed.data;
    const supabase = createSupabaseAdminClient();
    const { data: storedOffer, error: offerReadError } = await supabase
      .from("duffel_offers")
      .select("*")
      .eq("duffel_offer_id", offerId)
      .maybeSingle();

    if (offerReadError) throw new Error(`Unable to read the selected offer: ${offerReadError.message}`);
    if (!storedOffer) {
      return NextResponse.json({ message: "The selected fare is not available." }, { status: 404 });
    }

    const offer = await getDuffelOffer(offerId, true);
    if (offer.id !== offerId) throw new Error("Duffel returned a different offer.");
    if (typeof offer.expires_at === "string" && Date.parse(offer.expires_at) <= Date.now()) {
      return NextResponse.json({ message: "This fare has expired. Search again." }, { status: 409 });
    }

    // This validates passenger count, exact offer passenger IDs, names, gender,
    // email, and E.164 phone mapping before the customer can be charged.
    buildDuffelPassengers(offer, passengers);

    const baseSupplierAmount = Number(offer.total_amount);
    if (!Number.isFinite(baseSupplierAmount) || baseSupplierAmount <= 0) {
      throw new Error("Duffel returned an invalid supplier amount.");
    }
    const currency = String(offer.total_currency || "").toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Duffel returned an invalid currency.");

    const availableServices = Array.isArray(offer.available_services) ? offer.available_services.filter((service): service is Record<string, unknown> => Boolean(service && typeof service === "object")) : [];
    const uniqueServiceIds = Array.from(new Set(serviceIds));
    const selectedServices = uniqueServiceIds.map((serviceId) => availableServices.find((service) => service.id === serviceId)).filter((service): service is Record<string, unknown> => Boolean(service));
    if (selectedServices.length !== uniqueServiceIds.length) return NextResponse.json({ message: "One or more airline services are no longer available. Review extras and try again." }, { status: 409 });
    const serviceTotal = selectedServices.reduce((sum, service) => {
      if (String(service.total_currency || "").toUpperCase() !== currency) throw new FlightBookingError("ancillary_currency_mismatch", "An airline service uses a different currency and cannot be added.");
      const amount = Number(service.total_amount); if (!Number.isFinite(amount) || amount < 0) throw new FlightBookingError("invalid_ancillary_amount", "An airline service price is invalid.");
      return sum + amount;
    }, 0);
    const price = calculateFlightPrice(baseSupplierAmount + serviceTotal);
    const customerAmountMinor = stripeMinorAmount(price.customerAmount, currency);
    const itinerary = summarizeItinerary(offer);
    const customerEmail = user.email || passengers[0].contactEmail;
    const description = `${itinerary.airline || "Flight"} Booking`;

    const { error: offerUpdateError } = await supabase
      .from("duffel_offers")
      .update({
        airline: itinerary.airline,
        total_amount: baseSupplierAmount,
        currency,
        raw_offer: offer,
        expires_at: typeof offer.expires_at === "string" ? offer.expires_at : null,
      })
      .eq("id", storedOffer.id);
    if (offerUpdateError) throw new Error(`Unable to refresh the selected offer: ${offerUpdateError.message}`);

    const { data: existingInvoice, error: invoiceReadError } = await supabase
      .from("invoices")
      .select("*")
      .eq("user_id", user.id)
      .eq("checkout_attempt_id", checkoutAttemptId)
      .maybeSingle();
    if (invoiceReadError) throw new Error(`Unable to resume checkout: ${invoiceReadError.message}`);

    let invoice = existingInvoice;
    if (invoice && (invoice.metadata?.offerId !== offerId || JSON.stringify(invoice.metadata?.serviceIds || []) !== JSON.stringify(uniqueServiceIds))) {
      return NextResponse.json({ message: "Checkout attempt does not match this offer." }, { status: 409 });
    }
    if (
      invoice &&
      (Number(invoice.customer_amount_minor) !== customerAmountMinor ||
        String(invoice.currency).toUpperCase() !== currency)
    ) {
      return NextResponse.json(
        { message: "The fare changed while checkout was starting. Start a new checkout." },
        { status: 409 },
      );
    }

    if (!invoice) {
      const created = await supabase
        .from("invoices")
        .insert({
          user_id: user.id,
          email: customerEmail,
          description,
          amount: price.customerAmount,
          currency: currency.toLowerCase(),
          status: "open",
          supplier_amount: price.supplierAmount,
          customer_amount: price.customerAmount,
          customer_amount_minor: customerAmountMinor,
          markup_amount: price.markupAmount,
          checkout_attempt_id: checkoutAttemptId,
          metadata: { offerId, type: "flight_booking", serviceIds: uniqueServiceIds },
        })
        .select("*")
        .single();
      if (created.error || !created.data) {
        throw new Error(`Unable to create invoice: ${created.error?.message || "unknown error"}`);
      }
      invoice = created.data;
    }

    const { data: existingBooking, error: bookingReadError } = await supabase
      .from("flight_bookings")
      .select("*")
      .eq("invoice_id", invoice.id)
      .maybeSingle();
    if (bookingReadError) throw new Error(`Unable to resume booking: ${bookingReadError.message}`);

    let booking = existingBooking;
    if (
      booking &&
      (booking.duffel_offer_id !== offerId ||
        Number(booking.customer_amount_minor) !== customerAmountMinor ||
        String(booking.currency).toUpperCase() !== currency ||
        JSON.stringify(booking.passenger_payload) !== JSON.stringify(passengers) ||
        JSON.stringify(booking.ancillary_payload || []) !== JSON.stringify(selectedServices))
    ) {
      return NextResponse.json(
        { message: "Passenger or fare details changed. Start a new checkout." },
        { status: 409 },
      );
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
          supplier_amount: price.supplierAmount,
          customer_amount: price.customerAmount,
          customer_amount_minor: customerAmountMinor,
          markup_amount: price.markupAmount,
          currency,
          status: "payment_pending",
          raw_offer: offer,
          ancillary_payload: selectedServices,
        })
        .select("*")
        .single();
      if (created.error || !created.data) {
        throw new Error(`Unable to create flight booking: ${created.error?.message || "unknown error"}`);
      }
      booking = created.data;
    }

    if (booking.duffel_offer_id !== offerId) {
      return NextResponse.json({ message: "Stored booking does not match this offer." }, { status: 409 });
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
        return NextResponse.json(
          { message: "This checkout session expired. Start checkout again." },
          { status: 409 },
        );
      }
    } else {
      session = await stripe.checkout.sessions.create(
        {
          mode: "payment",
          customer_email: customerEmail,
          client_reference_id: booking.id,
          line_items: [
            {
              price_data: {
                currency: currency.toLowerCase(),
                product_data: { name: description },
                unit_amount: customerAmountMinor,
              },
              quantity: 1,
            },
          ],
          metadata: {
            invoiceId: invoice.id,
            bookingId: booking.id,
            offerId,
            userId: user.id,
            type: "flight_booking",
          },
          payment_intent_data: {
            metadata: {
              invoiceId: invoice.id,
              bookingId: booking.id,
              offerId,
              type: "flight_booking",
            },
          },
          success_url: siteUrl("/payment/success?session_id={CHECKOUT_SESSION_ID}"),
          cancel_url: siteUrl("/checkout?payment=cancelled"),
        },
        { idempotencyKey: `flight-checkout-${invoice.id}` },
      );

      const [invoiceUpdate, bookingUpdate] = await Promise.all([
        supabase
          .from("invoices")
          .update({ stripe_checkout_session_id: session.id })
          .eq("id", invoice.id),
        supabase
          .from("flight_bookings")
          .update({ stripe_session_id: session.id })
          .eq("id", booking.id),
      ]);
      if (invoiceUpdate.error || bookingUpdate.error) {
        throw new Error(
          `Unable to persist Stripe session: ${invoiceUpdate.error?.message || bookingUpdate.error?.message}`,
        );
      }
    }

    if (!session.url) throw new Error("Stripe did not return a checkout URL.");
    await sendInvoiceEmail(
      customerEmail,
      description,
      price.customerAmount,
      currency,
      invoice.id,
      session.url,
    );

    return NextResponse.json({ url: session.url, bookingId: booking.id });
  } catch (error) {
    console.error("Flight checkout failed", { message: messageFrom(error) });
    const status = messageFrom(error) === "Unauthorized"
      ? 401
      : error instanceof FlightBookingError
        ? 400
        : 500;
    return NextResponse.json(
      {
        message:
          status === 401
            ? "Authentication required."
            : error instanceof FlightBookingError
              ? error.message
              : "Unable to start payment.",
      },
      { status },
    );
  }
}
