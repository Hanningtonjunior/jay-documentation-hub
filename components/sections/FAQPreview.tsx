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

type FaqItem = { id: string; question: string; answer: string };

export function FAQPreview({ items }: { items: FaqItem[] }) {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  return (
    <section id="faq" className="scroll-mt-24 py-20 px-4 sm:px-6 lg:px-8 bg-slate-50">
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
            {items.map((faq, i) => (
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
            {!items.length ? <p className="px-6 py-5 text-sm text-slate-500">No published FAQs are available yet. Contact the team for help.</p> : null}
          </Accordion>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.4 }}
          className="text-center mt-8">
          <a href="/contact"
            className="inline-flex items-center gap-2 text-blue-600 font-semibold text-sm hover:gap-3 transition-all duration-200">
            Ask another question <ArrowRight className="w-4 h-4" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}

export default FAQPreview;
