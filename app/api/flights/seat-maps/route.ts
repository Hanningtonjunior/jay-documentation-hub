import { NextRequest, NextResponse } from "next/server";

const DUFFEL_API_URL = "https://api.duffel.com";

export async function POST(req: NextRequest) {
  try {
    const { offerId } = await req.json();

    if (!offerId) {
      return NextResponse.json(
        { message: "offerId is required." },
        { status: 400 }
      );
    }

    const token = process.env.DUFFEL_ACCESS_TOKEN;

    if (!token) {
      return NextResponse.json(
        {
          message: "Missing DUFFEL_ACCESS_TOKEN environment variable.",
        },
        { status: 500 }
      );
    }

    const response = await fetch(
      `${DUFFEL_API_URL}/air/seat_maps?offer_id=${encodeURIComponent(
        offerId
      )}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Duffel-Version": "v2",
        },
        cache: "no-store",
      }
    );

    const payload = await response.json();

    if (!response.ok) {
      return NextResponse.json(payload, {
        status: response.status,
      });
    }

    return NextResponse.json({
      seatMaps: payload.data ?? [],
      meta: payload.meta ?? {},
    });
  } catch (error) {
    console.error("Duffel seat maps error:", error);

    return NextResponse.json(
      {
        message: "Failed to load seat maps.",
      },
      { status: 500 }
    );
  }
}