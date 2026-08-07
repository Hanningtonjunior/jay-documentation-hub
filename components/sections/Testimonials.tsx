"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";

const TESTIMONIALS = [
  {
    id: 1,
    name: "Sarah Mitchell",
    location: "London, UK",
    avatar: "SM",
    avatarBg: "from-blue-500 to-blue-700",
    rating: 5,
    title: "Absolutely seamless experience!",
    text: "JAY Travel planned our entire Bali honeymoon from scratch. The visa processing was lightning-fast, the hotel recommendations were spot-on, and our travel advisor was available even during the trip. Worth every penny.",
    trip: "Bali Honeymoon · 14 nights",
    date: "May 2026",
  },
  {
    id: 2,
    name: "James Okafor",
    location: "Lagos, Nigeria",
    avatar: "JO",
    avatarBg: "from-purple-500 to-purple-700",
    rating: 5,
    title: "Best price I found anywhere",
    text: "I searched every major platform before booking with JAY. Not only did they have the cheapest business-class fare to Dubai, but the entire booking took under 3 minutes. Customer service is world-class.",
    trip: "Lagos → Dubai · Business Class",
    date: "April 2026",
  },
  {
    id: 3,
    name: "Priya Sharma",
    location: "Mumbai, India",
    avatar: "PS",
    avatarBg: "from-rose-500 to-pink-600",
    rating: 5,
    title: "Visa approval in 48 hours!",
    text: "I was stressed about my UK visa application, but the JAY visa team walked me through every document requirement. My visa was approved in just 48 hours. I couldn't believe how smooth the process was.",
    trip: "UK Visa · Tourist",
    date: "March 2026",
  },
  {
    id: 4,
    name: "David Chen",
    location: "Sydney, Australia",
    avatar: "DC",
    avatarBg: "from-teal-500 to-emerald-600",
    rating: 5,
    title: "Family trip made effortless",
    text: "Organising a Japan trip for 6 people including two toddlers sounded like a nightmare. Our JAY advisor created a perfect child-friendly itinerary and pre-booked everything. The kids loved it!",
    trip: "Tokyo & Kyoto Family Trip · 12 nights",
    date: "February 2026",
  },
  {
    id: 5,
    name: "Amara Diallo",
    location: "Paris, France",
    avatar: "AD",
    avatarBg: "from-amber-500 to-orange-600",
    rating: 5,
    title: "Loyalty points are genuinely rewarding",
    text: "I've been with JAY for three years now and the loyalty programme is real — I just redeemed 40,000 points for a business-class upgrade to New York. No hidden catches, no expiry tricks.",
    trip: "Paris → New York · Upgrade Redemption",
    date: "January 2026",
  },
  {
    id: 6,
    name: "Ravi Patel",
    location: "Dubai, UAE",
    avatar: "RP",
    avatarBg: "from-sky-500 to-blue-600",
    rating: 5,
    title: "24/7 support saved our holiday",
    text: "Our flight was cancelled at midnight. One call to JAY Travel and within 30 minutes we were rebooked on the next available flight at no extra cost. That's the level of service that keeps me coming back.",
    trip: "Dubai → Maldives Emergency Rebook",
    date: "December 2025",
  },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`w-3.5 h-3.5 ${i < rating ? "text-amber-400 fill-amber-400" : "text-slate-200 fill-slate-200"}`} />
      ))}
    </div>
  );
}

function TestimonialCard({
  t, isActive, onClick,
}: {
  t: typeof TESTIMONIALS[0]; isActive: boolean; onClick: () => void;
}) {
  return (
    <motion.div
      onClick={onClick}
      layout
      animate={{ opacity: isActive ? 1 : 0.45, scale: isActive ? 1 : 0.97 }}
      transition={{ duration: 0.35 }}
      className={`relative bg-white rounded-2xl p-6 border transition-shadow duration-300 cursor-pointer ${
        isActive ? "shadow-xl border-blue-100" : "shadow-sm border-slate-100 hover:shadow-md"
      }`}
      style={isActive ? { boxShadow: "0 20px 60px rgba(37,99,235,0.12)" } : {}}
    >
      {/* Quote */}
      <div className="absolute top-5 right-5 opacity-8">
        <Quote className={`w-10 h-10 fill-current ${isActive ? "text-blue-200" : "text-slate-100"}`} />
      </div>

      <StarRating rating={t.rating} />

      <p className={`text-sm leading-relaxed mt-3 mb-5 line-clamp-4 ${isActive ? "text-slate-700" : "text-slate-400"}`}>
        &ldquo;{t.text}&rdquo;
      </p>

      <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
        <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
          {t.avatar}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-bold ${isActive ? "text-slate-900" : "text-slate-500"}`}>{t.name}</p>
          <p className="text-xs text-slate-400">{t.location}</p>
        </div>
      </div>

      {isActive && (
        <div className="mt-3 pt-3 border-t border-slate-50">
          <p className="text-xs text-blue-600 font-semibold">{t.trip}</p>
          <p className="text-xs text-slate-400 mt-0.5">{t.date}</p>
        </div>
      )}
    </motion.div>
  );
}

// Show 3 at a time in a window of 6
function getWindow(active: number, total: number): [number, number, number] {
  const i0 = active % total;
  const i1 = (active + 1) % total;
  const i2 = (active + 2) % total;
  return [i0, i1, i2];
}

export function Testimonials() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  const next = useCallback(() => setActive(v => (v + 1) % TESTIMONIALS.length), []);
  const prev = useCallback(() => setActive(v => (v - 1 + TESTIMONIALS.length) % TESTIMONIALS.length), []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(next, 5500);
    return () => clearInterval(id);
  }, [next, paused]);

  const [i0, i1, i2] = getWindow(active, TESTIMONIALS.length);

  return (
    <section
      className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div ref={titleRef} className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-6">
          <div>
            <motion.span initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5 }}
              className="inline-block text-xs font-bold text-blue-600 uppercase tracking-[0.22em] mb-3">
              Traveller Stories
            </motion.span>
            <motion.h2 initial={{ opacity: 0, y: 16 }} animate={isTitleInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.55, delay: 0.1 }}
              className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Real People,{" "}
              <span className="text-blue-600">Real Journeys</span>
            </motion.h2>
          </div>

          {/* Summary stats */}
          <motion.div initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5, delay: 0.2 }}
            className="flex gap-8 shrink-0">
            {[
              { value: "4.9/5", label: "Average Rating" },
              { value: "98%", label: "Would Recommend" },
              { value: "2.4M+", label: "Happy Travellers" },
            ].map(s => (
              <div key={s.label} className="text-center">
                <p className="text-2xl font-extrabold text-blue-600">{s.value}</p>
                <p className="text-xs text-slate-500 mt-0.5 whitespace-nowrap">{s.label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* 3-up grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {[i0, i1, i2].map((idx, pos) => (
            <TestimonialCard
              key={TESTIMONIALS[idx].id}
              t={TESTIMONIALS[idx]}
              isActive={pos === 0}
              onClick={() => setActive(idx)}
            />
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {TESTIMONIALS.map((_, i) => (
              <button key={i} onClick={() => setActive(i)}
                className={`transition-all duration-300 rounded-full ${i === active ? "w-6 h-2 bg-blue-600" : "w-2 h-2 bg-slate-200 hover:bg-slate-300"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={prev}
              className="p-2.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all duration-200 shadow-sm">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={next}
              className="p-2.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all duration-200 shadow-sm">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Testimonials;
