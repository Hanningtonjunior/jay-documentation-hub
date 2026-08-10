"use client";

import { memo } from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { Sparkles } from "lucide-react";

import { Counter } from "./Counter";
import { TRUST_BADGES } from "./hero.data";
import type { HeroContentConfig } from "./hero.types";
import { cn } from "@/lib/utils";

interface HeroContentProps {
  content: HeroContentConfig;
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

const ctaStyles: Record<HeroContentConfig["ctas"][number]["intent"], string> = {
  primary:
    "bg-gradient-to-r from-brand-500 to-brand-700 text-white shadow-[0_18px_40px_-12px_rgba(21,92,245,0.7)] hover:shadow-[0_22px_50px_-10px_rgba(21,92,245,0.85)] hover:-translate-y-0.5",
  secondary:
    "bg-white/15 text-white ring-1 ring-inset ring-white/40 backdrop-blur-md hover:bg-white/25 hover:-translate-y-0.5",
  ghost:
    "text-white/90 ring-1 ring-inset ring-white/20 hover:bg-white/10 hover:text-white",
};

function HeroContentComponent({ content }: HeroContentProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      variants={container}
      initial={reduceMotion ? "show" : "hidden"}
      animate="show"
      className="relative z-10 max-w-2xl text-center lg:text-left"
    >
      {/* Eyebrow */}
      <motion.div variants={item} className="flex justify-center lg:justify-start">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white ring-1 ring-inset ring-white/25 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
          {content.eyebrow}
        </span>
      </motion.div>

      {/* Headline */}
      <motion.h1
        variants={item}
        className="mt-6 text-balance text-[clamp(2.5rem,6.5vw,4.75rem)] font-bold leading-[1.02] tracking-tight text-white"
      >
        {content.headline}
      </motion.h1>

      {/* Secondary animated lines / chips */}
      <motion.div
        variants={item}
        className="mt-5 flex flex-wrap justify-center gap-x-3 gap-y-2 lg:justify-start"
      >
        {content.secondaryLines.map((line, i) => (
          <motion.span
            key={line}
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="bg-gradient-to-r from-brand-200 via-white to-gold-300 bg-clip-text text-2xl font-semibold text-transparent sm:text-3xl md:text-4xl"
          >
            {line}
          </motion.span>
        ))}
      </motion.div>

      {/* Description */}
      <motion.p
        variants={item}
        className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-200/90 sm:text-lg lg:mx-0"
      >
        {content.description}
      </motion.p>

      {/* CTAs */}
      <motion.div
        variants={item}
        className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center lg:justify-start"
      >
        {content.ctas.map((cta) => {
          const Icon = cta.icon;
          return (
            <Link
              key={cta.label}
              href={cta.href}
              className={cn(
                "group inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
                ctaStyles[cta.intent],
              )}
            >
              {Icon ? (
                <Icon
                  className="h-4 w-4 transition-transform duration-300 group-hover:scale-110"
                  aria-hidden="true"
                />
              ) : null}
              {cta.label}
            </Link>
          );
        })}
      </motion.div>

      {/* Trust badges */}
      {TRUST_BADGES.length ? <motion.ul
        variants={item}
        className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 lg:justify-start"
        aria-label="Trust indicators"
      >
        {TRUST_BADGES.map((badge) => (
          <li key={badge.id} className="flex items-center gap-2 text-sm text-white/90">
            <span className="font-bold text-white">
              {badge.animate === false ? (
                <>
                  {badge.prefix ? <span aria-hidden="true">{badge.prefix} </span> : null}
                  {badge.value}
                  {badge.suffix}
                </>
              ) : (
                <Counter
                  value={badge.value}
                  decimals={badge.decimals}
                  prefix={badge.prefix}
                  suffix={badge.suffix}
                />
              )}
            </span>
            <span className="text-white/65">{badge.label}</span>
          </li>
        ))}
      </motion.ul> : null}
    </motion.div>
  );
}

export const HeroContent = memo(HeroContentComponent);
export default HeroContent;
