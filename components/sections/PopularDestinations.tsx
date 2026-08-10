// components/sections/PopularDestinations.tsx
'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useInView } from 'framer-motion';
import { MapPin, ArrowRight } from 'lucide-react';

interface Destination {
  id: string;
  name: string;
  country: string;
  region: string;
  image: string;
}

const DESTINATIONS: Destination[] = [
  {
    id: "dubai",
    name: "Dubai",
    country: "United Arab Emirates",
    region: "Middle East",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&q=80&auto=format&fit=crop",
  },
  {
    id: "kuwait",
    name: "Kuwait City",
    country: "Kuwait",
    region: "Middle East",
    image:
      "https://images.unsplash.com/photo-1578922746465-3a80a228f223?w=1200&q=80&auto=format&fit=crop",
  },
  {
    id: "entebbe",
    name: "Entebbe",
    country: "Uganda",
    region: "East Africa",
    image:
      "https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=1200&q=80&auto=format&fit=crop",
  },
  {
    id: "istanbul",
    name: "Istanbul",
    country: "Türkiye",
    region: "Europe & Asia",
    image:
      "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=1200&q=80&auto=format&fit=crop",
  },
  {
    id: "bangkok",
    name: "Bangkok",
    country: "Thailand",
    region: "South-East Asia",
    image:
      "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=1200&q=80&auto=format&fit=crop",
  },
  {
    id: "maldives",
    name: "Maldives",
    country: "Maldives",
    region: "Indian Ocean",
    image:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80&auto=format&fit=crop",
  },
];

function DestCard({ dest, index, featured = false }: { dest: Destination; index: number; featured?: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });

  return (
    <motion.a
      ref={ref}
      href="/flights/search"
      aria-label={`Search flights for ${dest.name}`}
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
      <Image
        src={dest.image}
        alt={dest.name}
        fill
        sizes={featured ? '(min-width: 768px) 58vw, 100vw' : '(min-width: 768px) 34vw, 100vw'}
        className="object-cover transition-transform duration-1000 ease-out group-hover:scale-110"
      />
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/5 group-hover:from-black/80 transition-all duration-300" />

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
              <p className="text-white font-semibold">Live search</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60">Hotels</p>
              <p className="text-white font-semibold">Request support</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60">Visa</p>
              <p className="text-white font-semibold">Check requirements</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/60">Travel Advisor</p>
              <p className="text-white font-semibold">Available</p>
            </div>
          </div>
        )}
      </div>
    </motion.a>
  );
}

export function PopularDestinations() {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  return (
    <section id="destinations" className="scroll-mt-24 py-24 px-4 sm:px-6 lg:px-8 bg-slate-50">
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
              Explore <span className="text-blue-600">Featured Destinations</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={isTitleInView ? { opacity: 1 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-4 max-w-2xl text-slate-500 leading-relaxed"
            >
              Choose a destination to start a live flight search, or request hotel, visa-document and planning support.
            </motion.p>
          </div>
          <motion.a
            href="/flights/search"
            initial={{ opacity: 0 }}
            animate={isTitleInView ? { opacity: 1 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex items-center gap-2 text-blue-600 font-semibold text-sm hover:gap-3 transition-all duration-200 shrink-0"
          >
            Search destinations <ArrowRight className="w-4 h-4" />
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
