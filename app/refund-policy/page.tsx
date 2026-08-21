import { permanentRedirect } from "next/navigation";

export default function LegacyRefundPolicyPage() {
  permanentRedirect("/policies/cancellation-changes-refunds");
}
