"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function HeroGlows() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      {/* Left Blue Glow */}
      <motion.div
        className="absolute left-[-10%] top-[15%] h-[520px] w-[520px] rounded-full bg-sky-500/20 blur-[180px]"
        animate={
          reduceMotion
            ? undefined
            : {
                x: [0, 30, 0],
                y: [0, -20, 0],
                scale: [1, 1.08, 1],
              }
        }
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Right Indigo Glow */}
      <motion.div
        className="absolute right-[-8%] bottom-[8%] h-[450px] w-[450px] rounded-full bg-indigo-500/20 blur-[180px]"
        animate={
          reduceMotion
            ? undefined
            : {
                x: [0, -25, 0],
                y: [0, 25, 0],
                scale: [1, 1.1, 1],
              }
        }
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Center Cyan Glow */}
      <motion.div
        className="absolute left-1/2 top-[55%] h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-cyan-400/15 blur-[150px]"
        animate={
          reduceMotion
            ? undefined
            : {
                opacity: [0.15, 0.35, 0.15],
                scale: [1, 1.12, 1],
              }
        }
        transition={{
          duration: 16,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </>
  );
}