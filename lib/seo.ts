import { company } from "@/lib/constants";
import { siteUrl } from "@/lib/utils";

export const travelBusinessJsonLd = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  name: company.name,
  slogan: company.tagline,
  url: siteUrl(),
  email: company.email,
  telephone: company.whatsapp,
  areaServed: company.markets,
  sameAs: []
};

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
      }
    }))
  };
}
