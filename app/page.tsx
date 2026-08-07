import { JsonLd } from "@/components/json-ld";
import { faqJsonLd } from "@/lib/seo";
import { faqs } from "@/lib/data";

import { Hero } from "@/components/hero";
import { SearchTabs } from "@/components/sections/SearchTabs";
import { PremiumServices } from "@/components/sections/PremiumServices";
import { PopularDestinations } from "@/components/sections/PopularDestinations";
import { WhyChooseUs } from "@/components/sections/WhyChooseUs";
import { Testimonials } from "@/components/sections/Testimonials";
import { TravelPartners } from "@/components/sections/TravelPartners";
import { LatestBlog } from "@/components/sections/LatestBlog";
import { FAQPreview } from "@/components/sections/FAQPreview";
import { FinalCTA } from "@/components/sections/FinalCTA";

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqJsonLd(faqs)} />

      <Hero variant="home" />


      <PremiumServices />

      <PopularDestinations />

      <WhyChooseUs />

      <Testimonials />

      <TravelPartners />

      <LatestBlog />

      <FAQPreview />

      <FinalCTA />

    </>
  );
}