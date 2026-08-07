import { company } from "@/lib/constants";

export const metadata = { title: "Cookie Policy" };

export default function CookiePolicyPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-accent">Cookie Policy</h1>
      <div className="mt-8 space-y-5 text-sm leading-7 text-slate-600">
        <p>{company.name} uses essential cookies for authentication, session security and portal access.</p>
        <p>When configured, we also use analytics technologies including Google Analytics 4 and Microsoft Clarity to understand site performance, form engagement and user experience.</p>
        <p>You can control cookies through your browser settings. Disabling essential cookies may prevent login, portal access or document vault functions.</p>
        <p>Analytics scripts only load when the relevant environment variables are configured for the deployment.</p>
      </div>
    </section>
  );
}
