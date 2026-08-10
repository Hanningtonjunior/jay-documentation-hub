import { redirect } from "next/navigation";

type Props = { searchParams: Promise<{ session_id?: string }> };

// Historical route kept as a non-mutating redirect. The canonical confirmation
// page reads persisted booking state and never completes payment in the browser.
export default async function LegacyPaymentSuccessPage({ searchParams }: Props) {
  const { session_id: sessionId } = await searchParams;
  redirect(sessionId ? `/payment/success?session_id=${encodeURIComponent(sessionId)}` : "/checkout");
}
