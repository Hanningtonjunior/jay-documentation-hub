import { LegalPolicy } from "@/components/legal-policy";
import { company } from "@/lib/constants";

export const metadata = { title: "Cookie Policy" };

export default function CookiePolicyPage() {
  return (
    <LegalPolicy title="Cookie & Analytics Policy">
      <section><h2 className="text-lg font-bold text-accent">Essential storage</h2><p>{company.name} uses essential cookies or browser storage for authentication, security, checkout continuity and preference persistence. Blocking these may prevent sign-in, the portal, document vault or booking checkout from functioning.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Optional analytics</h2><p>When configured, Google Analytics 4 and Microsoft Clarity load only after the on-site analytics choice is accepted. Declining stores the choice locally and prevents those scripts from loading. Provider retention and regional consent configuration must also be reviewed before launch.</p></section>
      <section><h2 className="text-lg font-bold text-accent">Managing your choice</h2><p>You can clear the site’s local storage to be asked again and can also use browser controls. A production consent-management platform may be required depending on operating and visitor jurisdictions; that decision requires owner legal review.</p></section>
    </LegalPolicy>
  );
}
