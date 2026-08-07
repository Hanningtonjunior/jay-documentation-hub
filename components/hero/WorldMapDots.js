"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function WorldMapDots() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="absolute inset-0 opacity-[0.08] mix-blend-screen">
      <svg
        className="h-full w-full"
        viewBox="0 0 1200 600"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <pattern
            id="hero-grid"
            width="22"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.3" fill="white" />
          </pattern>

          <radialGradient
            id="hero-fade"
            cx="50%"
            cy="50%"
            r="65%"
          >
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>

          <mask id="hero-mask">
            <ellipse
              cx="600"
              cy="300"
              rx="560"
              ry="280"
              fill="url(#hero-fade)"
            />
          </mask>
        </defs>

        <rect
          width="1200"
          height="600"
          fill="url(#hero-grid)"
          mask="url(#hero-mask)"
        />

        <g
          stroke="white"
          strokeOpacity="0.22"
          fill="none"
          mask="url(#hero-mask)"
        >
          <ellipse cx="600" cy="300" rx="520" ry="240" />
          <ellipse cx="600" cy="300" rx="340" ry="240" />
          <ellipse cx="600" cy="300" rx="160" ry="240" />

          <ellipse cx="600" cy="300" rx="520" ry="120" />

          <line x1="80" y1="300" x2="1120" y2="300" />
        </g>

        {/* Flight Routes */}

        <motion.path
          d="M230 320 C420 160 640 160 940 250"
          stroke="#60A5FA"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={
            reduceMotion
              ? { pathLength: 1 }
              : { pathLength: [0, 1] }
          }
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        <motion.path
          d="M320 420 C520 260 720 240 980 360"
          stroke="#38BDF8"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={
            reduceMotion
              ? { pathLength: 1 }
              : { pathLength: [0, 1] }
          }
          transition={{
            duration: 10,
            delay: 1,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Airport Nodes */}

        <circle cx="230" cy="320" r="4" fill="#38BDF8" />
        <circle cx="940" cy="250" r="4" fill="#38BDF8" />
        <circle cx="320" cy="420" r="4" fill="#60A5FA" />
        <circle cx="980" cy="360" r="4" fill="#60A5FA" />
      </svg>
    </div>
  );
}