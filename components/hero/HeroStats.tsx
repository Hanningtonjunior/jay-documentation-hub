"use client";

import { memo } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { Counter } from "./Counter";
import { HERO_STATS } from "./hero.data";
import { cn } from "@/lib/utils";

interface HeroStatsProps {
  className?: string;
}

function HeroStatsComponent({ className }: HeroStatsProps) {
  const reduceMotion = useReducedMotion();

  if (!HERO_STATS.length) return null;

  return (
    <motion.dl
      initial={reduceMotion ? false : { opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.9, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/20 bg-white/10 backdrop-blur-xl sm:grid-cols-4",
        className,
      )}
    >
      {HERO_STATS.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.id}
            className="flex flex-col items-center gap-1 bg-white/5 px-4 py-6 text-center transition-colors hover:bg-white/10"
          >
            <Icon className="mb-1 h-5 w-5 text-gold-400" aria-hidden="true" />
            <dd className="text-2xl font-bold text-white sm:text-3xl">
              <Counter value={stat.value} decimals={stat.decimals} suffix={stat.suffix} />
            </dd>
            <dt className="text-xs font-medium uppercase tracking-wide text-white/70">
              {stat.label}
            </dt>
          </div>
        );
      })}
    </motion.dl>
  );
}

export const HeroStats = memo(HeroStatsComponent);
export default HeroStats;
