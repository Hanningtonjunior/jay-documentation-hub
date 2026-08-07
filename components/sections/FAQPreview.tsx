"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowRight, HelpCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    id: "q1",
    question: "How do I get the best fare for my flight?",
    answer: "Book 6–8 weeks in advance for short-haul flights and 3–6 months ahead for long-haul. Use our flexible date search to compare fares across a 30-day window, and set up a Fare Alert to be notified when prices drop. JAY's Best Price Guarantee means we'll refund the difference if you find a lower price elsewhere.",
  },
  {
    id: "q2",
    question: "What documents do I need to apply for a visa?",
    answer: "Requirements vary by nationality and destination, but most visa applications need: a valid passport (6+ months validity), completed application form, recent passport-sized photos, travel itinerary, bank statements (last 3 months), and proof of accommodation. Use our Visa Eligibility Checker to get a personalised document checklist for your specific journey.",
  },
  {
    id: "q3",
    question: "Can I cancel or change my booking?",
    answer: "Flexibility depends on the fare type selected. Most hotel bookings through JAY Travel include free cancellation up to 48–72 hours before check-in. For flights, we offer flexible fare upgrades at booking. If your plans change, contact our 24/7 support team — we'll find the most cost-effective solution including rebooking, credits, or refunds where applicable.",
  },
  {
    id: "q4",
    question: "How does the Travel Advisor service work?",
    answer: "After submitting your travel preferences (destination, budget, duration, interests), you're matched with a certified advisor who specialises in your destination. Your advisor creates a detailed day-by-day itinerary, handles all bookings, and remains available throughout your trip. The initial consultation is completely free.",
  },
  {
    id: "q5",
    question: "Is my payment information secure?",
    answer: "Yes. All transactions on JAY Travel are processed through Stripe's PCI DSS Level 1 certified payment infrastructure — the highest level of payment security certification. We never store your full card details on our servers. All data is encrypted in transit (TLS 1.3) and at rest.",
  },
  {
    id: "q6",
    question: "How does the JAY Loyalty programme work?",
    answer: "You earn 1 JAY Point for every $1 spent on any booking. Points can be redeemed for flight upgrades, free hotel nights, lounge access passes, and exclusive member experiences. Points don't expire as long as you make at least one booking every 24 months. Reach Gold status (10,000 points/year) to unlock priority support and bonus point multipliers.",
  },
];

export function FAQPreview() {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-3xl mx-auto">
        <div ref={titleRef} className="text-center mb-12">
          <motion.span initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5 }}
            className="inline-block text-xs font-bold text-blue-600 uppercase tracking-[0.2em] mb-3">
            FAQ
          </motion.span>
          <motion.h2 initial={{ opacity: 0, y: 20 }} animate={isTitleInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.1 }}
            className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
            Frequently Asked <span className="text-blue-600">Questions</span>
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.6, delay: 0.2 }}
            className="text-slate-500 text-base">
            Quick answers to the things travellers ask us most.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
          className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden"
        >
          <Accordion type="single" collapsible className="divide-y divide-slate-100">
            {FAQS.map((faq, i) => (
              <motion.div key={faq.id}
                initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.07, duration: 0.4 }}>
                <AccordionItem value={faq.id} className="border-none px-6">
                  <AccordionTrigger className="text-sm font-semibold text-slate-800 hover:text-blue-600 hover:no-underline py-5 text-left">
                    <span className="flex items-start gap-3">
                      <HelpCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      {faq.question}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-slate-500 text-sm leading-relaxed pb-5 pl-7">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.4 }}
          className="text-center mt-8">
          <a href="/faq"
            className="inline-flex items-center gap-2 text-blue-600 font-semibold text-sm hover:gap-3 transition-all duration-200">
            View all FAQs <ArrowRight className="w-4 h-4" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}

export default FAQPreview;
