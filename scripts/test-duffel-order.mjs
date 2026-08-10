import process from "node:process";

const token = process.env.DUFFEL_ACCESS_TOKEN?.trim();
if (!token) throw new Error("DUFFEL_ACCESS_TOKEN is required.");
if (!token.toLowerCase().includes("test")) {
  throw new Error("Refusing to create an order with a non-test Duffel token.");
}

const headers = {
  Accept: "application/json",
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
  "Duffel-Version": "v2",
};

async function request(path, options = {}) {
  const response = await fetch(`https://api.duffel.com${path}`, {
    ...options,
    headers,
    signal: AbortSignal.timeout(30_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const first = payload.errors?.[0];
    throw new Error(`${response.status} ${first?.code || "duffel_error"}: ${first?.message || first?.title || "Request failed"}`);
  }
  return payload.data;
}

const departure = new Date();
departure.setUTCDate(departure.getUTCDate() + 30);
const departureDate = departure.toISOString().slice(0, 10);

const offerRequest = await request("/air/offer_requests", {
  method: "POST",
  body: JSON.stringify({
    data: {
      cabin_class: "economy",
      slices: [{ origin: "LHR", destination: "JFK", departure_date: departureDate }],
      passengers: [{ type: "adult" }],
    },
  }),
});

const candidate = offerRequest.offers?.find(
  (offer) => !offer.partial && !offer.passenger_identity_documents_required,
);
if (!candidate?.id) throw new Error("Duffel returned no bookable test offer.");

const offer = await request(`/air/offers/${encodeURIComponent(candidate.id)}`);
const passenger = offer.passengers?.[0];
if (!passenger?.id) throw new Error("The exact offer passenger ID is missing.");

const order = await request("/air/orders", {
  method: "POST",
  body: JSON.stringify({
    data: {
      type: "instant",
      selected_offers: [offer.id],
      payments: [
        {
          type: "balance",
          amount: offer.total_amount,
          currency: offer.total_currency,
        },
      ],
      passengers: [
        {
          id: passenger.id,
          title: "mr",
          given_name: "Jay",
          family_name: "Tester",
          born_on: "1987-07-24",
          gender: "m",
          email: "booking-test@example.com",
          phone_number: "+442080160508",
        },
      ],
      metadata: { integration_test: "jay_documentation_hub" },
    },
  }),
});

const ticketNumbers = (order.documents || [])
  .filter((document) => document.type === "electronic_ticket")
  .map((document) => document.unique_identifier);

console.log(JSON.stringify({
  ok: true,
  offerId: offer.id,
  passengerId: passenger.id,
  supplierAmount: offer.total_amount,
  currency: offer.total_currency,
  orderId: order.id,
  bookingReference: order.booking_reference,
  status: order.status,
  ticketNumbers,
}, null, 2));
