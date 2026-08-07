"use client";

import { memo } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { FLOATING_CARDS } from "./hero.data";
import { cn } from "@/lib/utils";

interface HeroCardsProps {
  className?: string;
}

function HeroCardsComponent({ className }: HeroCardsProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 hidden lg:block", className)}
    >
      {FLOATING_CARDS.map((card) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.id}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.6 + card.delay * 0.25, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className={cn("absolute", card.position)}
          >
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -14, 0] }}
              transition={{ duration: 6 + card.delay, repeat: Infinity, ease: "easeInOut", delay: card.delay }}
              className="flex w-44 items-center gap-3 rounded-2xl border border-white/30 bg-white/15 p-3.5 shadow-[0_20px_50px_-20px_rgba(2,6,23,0.8)] backdrop-blur-xl"
            >
              <span
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white ring-1 ring-inset ring-white/30",
                  card.accent,
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{card.title}</p>
                <p className="truncate text-xs text-white/70">{card.subtitle}</p>
              </div>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

export const HeroCards = memo(HeroCardsComponent);
export default HeroCards;
