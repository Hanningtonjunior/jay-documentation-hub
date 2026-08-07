"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function HeroOverlays() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      {/* Base dark overlay */}
      <div className="absolute inset-0 bg-black/35" />

      {/* Cinematic vertical gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/35 to-slate-950/90" />

      {/* Blue luxury gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-sky-950/60 via-transparent to-indigo-950/30 mix-blend-multiply" />

      {/* Radial spotlight */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,255,255,0.10),transparent_55%)]" />

      {/* Top light */}
      <motion.div
        className="absolute -top-40 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-sky-400/10 blur-[140px]"
        animate={
          reduceMotion
            ? undefined
            : {
                scale: [1, 1.12, 1],
                opacity: [0.25, 0.45, 0.25],
              }
        }
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Animated light sweep */}
      <motion.div
        className="absolute top-0 left-[-40%] h-full w-[30%] rotate-12 bg-gradient-to-r from-transparent via-white/10 to-transparent blur-3xl"
        animate={
          reduceMotion
            ? undefined
            : {
                x: ["0%", "500%"],
              }
        }
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "linear",
        }}
      />
    </>
  );
}