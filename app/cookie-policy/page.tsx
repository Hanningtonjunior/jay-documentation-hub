import { permanentRedirect } from "next/navigation";

export default function LegacyCookiePolicyPage() {
  permanentRedirect("/policies/cookies");
}
