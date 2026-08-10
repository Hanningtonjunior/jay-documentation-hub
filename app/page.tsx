import { JsonLd } from "@/components/json-ld";
import { faqJsonLd } from "@/lib/seo";
import { createSupabaseAdminClient } from "@/lib/supabase";

import { Hero } from "@/components/hero";
import { PremiumServices } from "@/components/sections/PremiumServices";
import { PopularDestinations } from "@/components/sections/PopularDestinations";
import { WhyChooseUs } from "@/components/sections/WhyChooseUs";
import { FAQPreview } from "@/components/sections/FAQPreview";
import { FinalCTA } from "@/components/sections/FinalCTA";

export const dynamic = "force-dynamic";

type FaqItem = { id: string; question: string; answer: string };

async function getFaqs(): Promise<FaqItem[]> {
  try {
    const { data, error } = await createSupabaseAdminClient()
      .from("faq_items")
      .select("id, question, answer")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    return error ? [] : data || [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const faqs = await getFaqs();
  return (
    <>
      {faqs.length ? <JsonLd data={faqJsonLd(faqs)} /> : null}

      <Hero variant="home" />


      <PremiumServices />

      <PopularDestinations />

      <WhyChooseUs />

      <FAQPreview items={faqs} />

      <FinalCTA />

    </>
  );
}
