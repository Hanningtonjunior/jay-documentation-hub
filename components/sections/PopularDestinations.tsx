// components/sections/PopularDestinations.tsx
'use client';

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import { MapPin, ArrowRight } from 'lucide-react';

type VisaType = 'visa-free' | 'on-arrival' | 'required';

interface Destination {
  id: string;
  name: string;
  country: string;
  region: string;
  image: string;
  avgFare: number;
  hotelFrom: number;
  visa: VisaType;
  tag?: string;
}

const DESTINATIONS: Destination[] = [
  {
    id: "dubai",
    name: "Dubai",
    country: "United Arab Emirates",
    region: "Middle East",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&q=80&auto=format&fit=crop",
    avgFare: 390,
    hotelFrom: 85,
    visa: "on-arrival",
    tag: "Most Popular",
  },
  {
    id: "kuwait",
    name: "Kuwait City",
    country: "Kuwait",
    region: "Middle East",
    image:
      "https://images.unsplash.com/photo-1578922746465-3a80a228f223?w=1200&q=80&auto=format&fit=crop",
    avgFare: 280,
    hotelFrom: 75,
    visa: "required",
    tag: "Business Hub",
  },
  {
    id: "entebbe",
    name: "Entebbe",
    country: "Uganda",
    region: "East Africa",
    image:
      "https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=1200&q=80&auto=format&fit=crop",
    avgFare: 250,
    hotelFrom: 35,
    visa: "visa-free",
    tag: "Home Destination",
  },
  {
    id: "istanbul",
    name: "Istanbul",
    country: "Türkiye",
    region: "Europe & Asia",
    image:
      "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=1200&q=80&auto=format&fit=crop",
    avgFare: 430,
    hotelFrom: 90,
    visa: "required",
    tag: "Trending",
  },
  {
    id: "bangkok",
    name: "Bangkok",
    country: "Thailand",
    region: "South-East Asia",
    image:
      "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=1200&q=80&auto=format&fit=crop",
    avgFare: 520,
    hotelFrom: 45,
    visa: "on-arrival",
  },
  {
    id: "maldives",
    name: "Maldives",
    country: "Maldives",
    region: "Indian Ocean",
    image:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80&auto=format&fit=crop",
    avgFare: 890,
    hotelFrom: 280,
    visa: "on-arrival",
    tag: "Luxury",
  },
];

const VISA_CONFIG: Record<VisaType, { label: string; bg: string; text: string }> = {
  'visa-free':  { label: 'Visa Free', bg: 'bg-emerald-500/20 backdrop-blur-sm', text: 'text-emerald-300' },
  'on-arrival': { label: 'On Arrival', bg: 'bg-amber-500/20 backdrop-blur-sm', text: 'text-amber-300' },
  'required':   { label: 'Visa Required', bg: 'bg-red-500/20 backdrop-blur-sm', text: 'text-red-300' },
};

function DestCard({ dest, index, featured = false }: { dest: Destination; index: number; featured?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });
  const v = VISA_CONFIG[dest.visa];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      whileHover={{ y: -10, scale: 1.02 }}
      transition={{
        duration: 0.35,
        delay: index * 0.07,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      className={`group relative overflow-hidden rounded-2xl cursor-pointer ${featured ? 'h-[440px]' : 'h-[220px]'}`}
    >
      {/* Image */}
      <img
        src={dest.image}
        alt={dest.name}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-110"
      />
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/5 group-hover:from-black/80 transition-all duration-300" />

      {/* Badges */}
      <div className="absolute top-3 left-3 flex gap-2">
        {dest.tag && <span className="px-2.5 py-1 bg-blue-600 text-white text-xs font-bold rounded-full">{dest.tag}</span>}
        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border border-white/20 ${v.bg} ${v.text}`}>{v.label}</span>
      </div>

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-5">
        <div className="flex items-center gap-1 text-white/60 text-xs mb-1">
          <MapPin className="w-3 h-3" />
          {dest.region}
        </div>
        <div className="flex items-end justify-between">
          <div>
            <h3 className={`font-extrabold text-white leading-none mb-0.5 ${featured ? 'text-3xl' : 'text-xl'}`}>{dest.name}</h3>
            <p className="text-white/60 text-xs">{dest.country}</p>
          </div>
          <motion.div
            whileHover={{ rotate: 45, scale: 1.15 }}
            transition={{ duration: 0.25 }}
          >
            <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 flex items-center justify-center shadow-xl">
              <ArrowRight className="w-3.5 h-3.5 text-white" />
            </div>
          </motion.div>
        </div>
        {featured && (
          <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/20">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60">Flights</p>
              <p className="text-white font-semibold">From ${dest.avgFare}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60">Hotels</p>
              <p className="text-white font-semibold">From ${dest.hotelFrom}/night</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60">Visa</p>
              <p className="text-white font-semibold">{VISA_CONFIG[dest.visa].label}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60">Travel Advisor</p>
              <p className="text-white font-semibold">Available</p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function PopularDestinations() {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-7xl mx-auto">
        {/* Header - same as before */}
        <div ref={titleRef} className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <motion.span
              initial={{ opacity: 0 }}
              animate={isTitleInView ? { opacity: 1 } : {}}
              transition={{ duration: 0.5 }}
              className="inline-block text-xs font-bold text-blue-600 uppercase tracking-[0.22em] mb-3"
            >
              Explore
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 16 }}
              animate={isTitleInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="text-3xl sm:text-5xl font-extrabold text-slate-900"
            >
              Explore Our <span className="text-blue-600">Most Popular Destinations</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={isTitleInView ? { opacity: 1 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-4 max-w-2xl text-slate-500 leading-relaxed"
            >
              Discover hand-picked destinations with flights, hotels, visa assistance and expert travel advice—all in one trusted platform.
            </motion.p>
          </div>
          <motion.a
            href="/destinations"
            initial={{ opacity: 0 }}
            animate={isTitleInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex items-center gap-2 text-blue-600 font-semibold text-sm hover:gap-3 transition-all duration-200 shrink-0"
          >
            View all destinations <ArrowRight className="w-4 h-4" />
          </motion.a>
        </div>

        {/* Grid - same as before */}
        <div className="grid grid-cols-12 gap-4 mb-4">
          <div className="col-span-12 md:col-span-7 h-[440px]">
            <DestCard dest={DESTINATIONS[0]} index={0} featured />
          </div>
          <div className="col-span-12 md:col-span-5 grid grid-rows-2 gap-4 h-[440px]">
            <DestCard dest={DESTINATIONS[1]} index={1} />
            <DestCard dest={DESTINATIONS[2]} index={2} />
          </div>
        </div>
        <div className="grid grid-cols-12 gap-4">
          {DESTINATIONS.slice(3).map((dest, i) => (
            <div key={dest.id} className="col-span-12 sm:col-span-6 md:col-span-4 h-[260px]">
              <DestCard dest={dest} index={i + 3} />
            </div>
          ))}
        </div>

        {/* Visa legend */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-400"
        >
          <span className="font-medium text-slate-500">Visa requirements:</span>
          {(Object.entries(VISA_CONFIG) as [VisaType, { label: string; bg: string; text: string }][]).map(([, v]) => (
            <span key={v.label} className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full inline-block ${v.text === 'text-emerald-300' ? 'bg-emerald-500' : v.text === 'text-amber-300' ? 'bg-amber-500' : 'bg-red-500'}`} />
              {v.label}
            </span>
          ))}
          <span>· Requirements vary by nationality</span>
        </motion.div>

        {/* CTA Banner - fixed with Next.js Link */}
        <div className="mt-16 rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 p-10 text-center text-white shadow-2xl">
          <h3 className="text-3xl font-bold">Ready for your next adventure?</h3>
          <p className="mt-3 max-w-2xl mx-auto text-blue-100">
            Flights, hotels, visas and expert travel planning—everything you need in one trusted platform.
          </p>
          <Link href="/consultation">
            <span className="inline-block mt-8 rounded-full bg-white px-8 py-4 font-semibold text-blue-700 transition hover:scale-105 cursor-pointer">
              Plan My Trip
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PopularDestinations;