"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { Plane, Building2, FileCheck, Users, ArrowUpRight } from "lucide-react";
import Image from "next/image";

const SERVICES = [
  {
    id: "flights",
    Icon: Plane,
    label: "Flights",
    title: "Fly Anywhere,\nAnytime",
    tagline: "Live Duffel fares · Secure payment · Airline confirmation",
    href: "/flights/search",
    image: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=900&q=85&auto=format&fit=crop",
    overlayFrom: "from-blue-900/80",
    overlayTo: "to-blue-600/30",
    accentHex: "#60a5fa",
    span: "col-span-12 md:col-span-7",
    height: "h-80 md:h-[340px]",
  },
  {
    id: "hotels",
    Icon: Building2,
    label: "Hotels",
    title: "Stay in\nStyle",
    tagline: "Request-based recommendations · Clear terms · Human support",
    href: "/hotels",
    image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=700&q=85&auto=format&fit=crop",
    overlayFrom: "from-purple-900/80",
    overlayTo: "to-purple-600/30",
    accentHex: "#c4b5fd",
    span: "col-span-12 md:col-span-5",
    height: "h-80 md:h-[340px]",
  },
  {
    id: "visa",
    Icon: FileCheck,
    label: "Visa Services",
    title: "Borders Made\nSimple",
    tagline: "Requirements guidance · Document review · Application support",
    href: "/visa-assistance",
    image: "https://images.unsplash.com/photo-1561489413-985b06da5bee?w=700&q=85&auto=format&fit=crop",
    overlayFrom: "from-teal-900/80",
    overlayTo: "to-teal-600/30",
    accentHex: "#5eead4",
    span: "col-span-12 md:col-span-5",
    height: "h-80 md:h-[340px]",
  },
  {
    id: "advisor",
    Icon: Users,
    label: "Travel Advisor",
    title: "Your Journey,\nPerfected",
    tagline: "Personalised planning · Documentation timing · Human support",
    href: "/travel-advisor",
    image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=900&q=85&auto=format&fit=crop",
    overlayFrom: "from-amber-900/80",
    overlayTo: "to-orange-600/30",
    accentHex: "#fbbf24",
    span: "col-span-12 md:col-span-7",
    height: "h-80 md:h-[340px]",
  },
];

function ServiceTile({ s, index }: { s: typeof SERVICES[0]; index: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <motion.a
      ref={ref}
      href={s.href}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay: index * 0.07, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={`group relative overflow-hidden rounded-2xl cursor-pointer block ${s.span} ${s.height}`}
    >
      {/* Photo */}
      <Image
        src={s.image}
        alt={s.label}
        fill
        sizes="(min-width: 768px) 58vw, 100vw"
        className="object-cover transition-transform duration-700 group-hover:scale-105"
      />

      {/* Gradient overlay */}
      <div className={`absolute inset-0 bg-gradient-to-t ${s.overlayFrom} ${s.overlayTo} transition-opacity duration-300`} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

      {/* Top-right icon badge */}
      <div className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center"
        style={{ background: `${s.accentHex}22`, border: `1px solid ${s.accentHex}44`, backdropFilter: "blur(8px)" }}>
        <s.Icon className="w-4 h-4" style={{ color: s.accentHex }} />
      </div>

      {/* Bottom content */}
      <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] mb-2" style={{ color: s.accentHex }}>{s.label}</p>
          <h3 className="text-2xl font-extrabold text-white leading-tight whitespace-pre-line mb-2">{s.title}</h3>
          <p className="text-white/60 text-xs font-medium leading-relaxed max-w-xs">{s.tagline}</p>
        </div>
        <motion.div
          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-white/10 border border-white/20 backdrop-blur-sm ml-4"
          whileHover={{ scale: 1.15, backgroundColor: "rgba(255,255,255,0.25)" }}
          transition={{ duration: 0.2 }}
        >
          <ArrowUpRight className="w-4 h-4 text-white" />
        </motion.div>
      </div>

      {/* Hover shine */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: `linear-gradient(135deg, ${s.accentHex}08 0%, transparent 60%)` }} />
    </motion.a>
  );
}

export function PremiumServices() {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">

        {/* Section header */}
        <div ref={titleRef} className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <motion.span
              initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5 }}
              className="inline-block text-xs font-bold text-blue-600 uppercase tracking-[0.22em] mb-3"
            >
              Our Services
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 16 }} animate={isTitleInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight"
            >
              Everything You Need {" "}
              <span className="text-blue-600">to Travel Smarter</span>
            </motion.h2>
          </div>
          <motion.p
            initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5, delay: 0.2 }}
            className="text-slate-400 text-sm max-w-xs sm:text-right leading-relaxed"
          >
            From booking to boarding — and everything in between.
          </motion.p>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-12 gap-4">
          {SERVICES.map((s, i) => <ServiceTile key={s.id} s={s} index={i} />)}
        </div>
      </div>
    </section>
  );
}

export default PremiumServices;
