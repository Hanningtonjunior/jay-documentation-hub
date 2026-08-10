"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Phone, ArrowRight, Shield, RotateCcw, BadgeDollarSign } from "lucide-react";
import Image from "next/image";

const TRUST = [
  { Icon: BadgeDollarSign, label: "Transparent pricing" },
  { Icon: RotateCcw,       label: "Fare terms shown" },
  { Icon: BadgeDollarSign, label: "Secure Stripe checkout" },
  { Icon: Shield,          label: "Protected document access" },
];

export function FinalCTA() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section ref={ref} className="relative overflow-hidden bg-slate-900">
      <div className="flex flex-col lg:flex-row min-h-[520px]">

        {/* Left — cinematic photo panel */}
        <div className="relative lg:w-[45%] min-h-[300px] lg:min-h-0 overflow-hidden">
          <Image
            src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1200&q=85&auto=format&fit=crop"
            alt="Travel"
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
          {/* Right-side fade into dark panel */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-slate-900 hidden lg:block" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent lg:hidden" />

        </div>

        {/* Right — dark content panel */}
        <div className="relative flex-1 flex items-center px-8 sm:px-12 lg:px-16 py-16 bg-slate-900">
          {/* Subtle radial glow */}
          <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 10% 50%, rgba(37,99,235,0.12) 0%, transparent 65%)" }} />

          <div className="relative max-w-lg">
            <motion.span
              initial={{ opacity: 0, y: -8 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.4 }}
              className="inline-block text-xs font-bold uppercase tracking-[0.22em] text-blue-400 mb-4"
            >
              Start Your Journey
            </motion.span>

            <motion.h2
              initial={{ opacity: 0, y: 20 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-5xl font-extrabold text-white leading-[1.1] tracking-tight mb-5"
            >
              Your Next Adventure{" "}
              <span className="text-blue-400">Starts With a Call</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 14 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.2 }}
              className="text-slate-400 text-base leading-relaxed mb-8"
            >
              Share your route, timing and document needs so the travel team can review the request and confirm available support.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }} animate={isInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-3 mb-10"
            >
              <motion.a
                href="/contact"
                whileHover={{ scale: 1.04, boxShadow: "0 12px 36px rgba(37,99,235,0.4)" }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-2.5 px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-full text-sm transition-colors duration-200"
              >
                <Phone className="w-4 h-4" />
                Contact Travel Team
              </motion.a>
              <motion.a
                href="/#destinations"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center justify-center gap-2 px-7 py-3.5 border border-slate-600 text-slate-300 hover:text-white hover:border-slate-400 font-semibold rounded-full text-sm transition-all duration-200"
              >
                Browse Destinations <ArrowRight className="w-4 h-4" />
              </motion.a>
            </motion.div>

            {/* Trust signals */}
            <motion.div
              initial={{ opacity: 0 }} animate={isInView ? { opacity: 1 } : {}} transition={{ delay: 0.5, duration: 0.5 }}
              className="grid grid-cols-2 gap-3"
            >
              {TRUST.map(item => (
                <div key={item.label} className="flex items-center gap-2 text-slate-500 text-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                  {item.label}
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FinalCTA;
