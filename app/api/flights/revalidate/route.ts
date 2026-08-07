import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { offer } = await request.json();

    if (!offer) {
      return NextResponse.json(
        {
          status: "error",
          message: "No offer supplied.",
        },
        { status: 400 }
      );
    }

    const expiresAt = new Date(offer.expires_at).getTime();

    if (expiresAt <= Date.now()) {
      return NextResponse.json({
        status: "expired",
        message: "This fare has expired.",
      });
    }

    const price = Number(offer.total_amount);

    return NextResponse.json({
      status: "confirmed",
      oldPrice: price,
      newPrice: price,
      offer,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        status: "error",
        message: "Unable to validate fare.",
      },
      { status: 500 }
    );
  }
}