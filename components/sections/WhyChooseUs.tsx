"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  BadgeDollarSign, HeadphonesIcon, ShieldCheck,
  Plane, Zap, FolderLock, ArrowRight,
} from "lucide-react";

const FEATURES = [
  {
    Icon: BadgeDollarSign,
    title: "Transparent Flight Pricing",
    description: "Supplier fare, customer total, currency and JAY markup are calculated separately on the server.",
    iconColor: "text-blue-600",
    iconBg: "bg-blue-50",
    number: "01",
  },
  {
    Icon: HeadphonesIcon,
    title: "Human Travel Support",
    description: "Contact JAY by email, WhatsApp or a consultation request when a trip needs personal review.",
    iconColor: "text-purple-600",
    iconBg: "bg-purple-50",
    number: "02",
  },
  {
    Icon: ShieldCheck,
    title: "Secure Payment Handling",
    description: "Stripe Checkout handles card details; JAY stores only the trusted payment and booking references needed for support.",
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50",
    number: "03",
  },
  {
    Icon: Plane,
    title: "Live Airline Offers",
    description: "Flight searches and airline order creation use current offers returned through Duffel.",
    iconColor: "text-sky-600",
    iconBg: "bg-sky-50",
    number: "04",
  },
  {
    Icon: Zap,
    title: "Verified Booking Confirmation",
    description: "A booking is shown as confirmed only after payment is recorded and the airline order succeeds.",
    iconColor: "text-amber-600",
    iconBg: "bg-amber-50",
    number: "05",
  },
  {
    Icon: FolderLock,
    title: "Private Customer Portal",
    description: "Authenticated customers can review bookings and access their private document vault.",
    iconColor: "text-rose-600",
    iconBg: "bg-rose-50",
    number: "06",
  },
];

function FeatureRow({ feature, index, side }: { feature: typeof FEATURES[0]; index: number; side: "left" | "right" }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: side === "left" ? -20 : 20 }}
      animate={isInView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.5, delay: index * 0.1, ease: "easeOut" }}
      className="group flex gap-5 py-7 border-b border-slate-100 last:border-0"
    >
      {/* Number + Icon */}
      <div className="flex flex-col items-center gap-3 shrink-0">
        <span className="text-xs font-bold text-slate-300 tracking-widest">{feature.number}</span>
        <div className={`w-11 h-11 rounded-2xl ${feature.iconBg} flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}>
          <feature.Icon className={`w-5 h-5 ${feature.iconColor}`} />
        </div>
      </div>

      {/* Content */}
      <div className="pt-1">
        <h3 className="text-base font-bold text-slate-900 mb-1.5 group-hover:text-blue-600 transition-colors duration-200">
          {feature.title}
        </h3>
        <p className="text-sm text-slate-500 leading-relaxed">{feature.description}</p>
      </div>
    </motion.div>
  );
}

export function WhyChooseUs() {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">

        {/* Section header */}
        <div ref={titleRef} className="text-center max-w-2xl mx-auto mb-16">
          <motion.span initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5 }}
            className="inline-block text-xs font-bold text-blue-600 uppercase tracking-[0.22em] mb-3">
            Why JAY Travel
          </motion.span>
          <motion.h2 initial={{ opacity: 0, y: 16 }} animate={isTitleInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.55, delay: 0.1 }}
            className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
            Built for Travellers,{" "}
            <span className="text-blue-600">By Travellers</span>
          </motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5, delay: 0.2 }}
            className="text-slate-500 text-base leading-relaxed">
            Practical travel workflows backed by secure payments, verified provider responses and human support.
          </motion.p>
        </div>

        {/* Two-column numbered feature list */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-20">
          <div>
            {FEATURES.slice(0, 3).map((f, i) => (
              <FeatureRow key={f.title} feature={f} index={i} side="left" />
            ))}
          </div>
          <div>
            {FEATURES.slice(3).map((f, i) => (
              <FeatureRow key={f.title} feature={f} index={i + 3} side="right" />
            ))}
          </div>
        </div>

        {/* CTA strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3, duration: 0.6 }}
          className="mt-16 bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden relative"
        >
          {/* Subtle bg texture */}
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 80% 50%, white 0%, transparent 60%)" }} />

          <div className="relative text-center sm:text-left">
            <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-1">Ready to explore the world?</h3>
            <p className="text-blue-200 text-sm">Search current fares or ask the team to review a complex journey.</p>
          </div>
          <motion.a href="/contact" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
            className="relative shrink-0 flex items-center gap-2 px-7 py-3.5 bg-white text-blue-700 font-bold rounded-full text-sm hover:bg-blue-50 transition-colors duration-200">
            Start Your Journey <ArrowRight className="w-4 h-4" />
          </motion.a>
        </motion.div>
      </div>
    </section>
  );
}

export default WhyChooseUs;
