import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/utils";

interface Props {
  searchParams: Promise<{
    session_id?: string;
  }>;
}

export default async function PaymentSuccessPage({
  searchParams,
}: Props) {
  const { session_id } = await searchParams;

  if (!session_id) {
    redirect("/checkout");
  }

  const response = await fetch(
    siteUrl("/api/payments/complete"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionId: session_id,
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    redirect("/checkout?payment=failed");
  }

  redirect("/portal?payment=success");
}
