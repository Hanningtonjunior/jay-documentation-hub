"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function AnalyticsScripts() {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;

  const [consent, setConsent] = useState<"accepted" | "declined" | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("jay-analytics-consent");
    setConsent(saved === "accepted" || saved === "declined" ? saved : null);
  }, []);
  function choose(value: "accepted" | "declined") {
    localStorage.setItem("jay-analytics-consent", value); setConsent(value);
  }

  return (
    <>
      {consent === "accepted" && gaId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');
            `}
          </Script>
        </>
      ) : null}
      {consent === "accepted" && clarityId ? (
        <Script id="clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${clarityId}");
          `}
        </Script>
      ) : null}
      {consent === null && (gaId || clarityId) ? <aside role="dialog" aria-label="Analytics preferences" className="fixed inset-x-4 bottom-4 z-[100] mx-auto max-w-3xl rounded-xl border bg-white p-5 shadow-2xl"><p className="font-semibold">Analytics preferences</p><p className="mt-2 text-sm text-slate-600">Essential authentication and security storage always operate. Optional Google Analytics and Microsoft Clarity scripts load only if you accept. Read the <Link className="text-primary underline" href="/cookie-policy">Cookie Policy</Link>.</p><div className="mt-4 flex flex-wrap gap-3"><Button type="button" onClick={() => choose("accepted")}>Accept analytics</Button><Button type="button" variant="outline" onClick={() => choose("declined")}>Decline optional analytics</Button></div></aside> : null}
    </>
  );
}
