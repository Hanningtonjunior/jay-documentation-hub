"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";

interface Partner {
  name: string;
  logo: string;
}

const PARTNERS: Partner[] = [
  {
    name: "Duffel",
    logo: `<svg viewBox="0 0 80 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="18" fill="#1a1a2e">Duffel</text></svg>`,
  },
  {
    name: "Booking.com",
    logo: `<svg viewBox="0 0 120 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="16" fill="#003580">Booking.com</text></svg>`,
  },
  {
    name: "Stripe",
    logo: `<svg viewBox="0 0 70 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="18" fill="#635BFF">Stripe</text></svg>`,
  },
  {
    name: "Visa",
    logo: `<svg viewBox="0 0 60 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="800" font-size="20" fill="#1A1F71">VISA</text></svg>`,
  },
  {
    name: "Mastercard",
    logo: `<svg viewBox="0 0 120 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="16" fill="#EB001B">Master</text><text x="58" y="18" font-family="system-ui" font-weight="700" font-size="16" fill="#F79E1B">card</text></svg>`,
  },
  {
    name: "OpenSky",
    logo: `<svg viewBox="0 0 90 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="17" fill="#2563EB">OpenSky</text></svg>`,
  },
  {
    name: "Amadeus",
    logo: `<svg viewBox="0 0 100 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="17" fill="#E2001A">Amadeus</text></svg>`,
  },
  {
    name: "IATA",
    logo: `<svg viewBox="0 0 60 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="800" font-size="18" fill="#003580">IATA</text></svg>`,
  },
  {
    name: "Sabre",
    logo: `<svg viewBox="0 0 70 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="18" fill="#002D72">Sabre</text></svg>`,
  },
  {
    name: "Galileo",
    logo: `<svg viewBox="0 0 80 24" fill="none" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="system-ui" font-weight="700" font-size="17" fill="#00509E">Galileo</text></svg>`,
  },
];

function PartnerLogo({ partner }: { partner: Partner }) {
  return (
    <div className="flex items-center justify-center px-8 py-3 shrink-0 opacity-50 hover:opacity-100 transition-opacity duration-300 grayscale hover:grayscale-0 transition-[filter] duration-300">
      <div
        className="h-7 flex items-center"
        dangerouslySetInnerHTML={{ __html: partner.logo }}
        title={partner.name}
        style={{ minWidth: 80 }}
      />
    </div>
  );
}

export function TravelPartners() {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  const doubled = [...PARTNERS, ...PARTNERS];

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-y border-slate-100">
      <div className="max-w-7xl mx-auto">
        <div ref={titleRef} className="text-center mb-10">
          <motion.span initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5 }}
            className="inline-block text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">
            Trusted Integrations & Partners
          </motion.span>
        </div>

        {/* Marquee strip */}
        <div className="relative overflow-hidden">
          {/* Fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

          <div className="flex animate-marquee">
            {doubled.map((partner, i) => (
              <PartnerLogo key={`${partner.name}-${i}`} partner={partner} />
            ))}
          </div>
        </div>

        {/* Certification badges */}
        <motion.div initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
          {["ATOL Protected", "IATA Accredited", "ISO 27001 Certified", "PCI DSS Compliant", "GDPR Compliant"].map(cert => (
            <span key={cert} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              {cert}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export default TravelPartners;
