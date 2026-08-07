"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";

interface Particle {
  id: number;
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

function seeded(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export default function HeroParticles() {
  const reduceMotion = useReducedMotion();

  const particles = useMemo(
    () =>
      Array.from({ length: reduceMotion ? 0 : 35 }, (_, i) => ({
        id: i,
        left: seeded(i + 1) * 100,
        top: seeded(i + 7) * 100,
        size: 2 + seeded(i + 13) * 5,
        duration: 12 + seeded(i + 19) * 18,
        delay: seeded(i + 23) * 8,
        opacity: 0.2 + seeded(i + 29) * 0.6,
      })),
    [reduceMotion]
  );

  return (
    <div className="absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          className="absolute rounded-full bg-white"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            filter: "blur(1px)",
          }}
          animate={{
            y: [0, -60, 0],
            opacity: [p.opacity, p.opacity * 0.2, p.opacity],
            scale: [1, 1.3, 1],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}