"use client";

import { memo, useEffect } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";

interface HeroBackgroundProps {
  image: string;
  video?: string;
  className?: string;
}

function HeroBackgroundComponent({
  image,
  video,
  className,
}: HeroBackgroundProps) {
  const reduceMotion = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springX = useSpring(pointerX, {
    stiffness: 60,
    damping: 18,
  });

  const springY = useSpring(pointerY, {
    stiffness: 60,
    damping: 18,
  });

  const imageX = useTransform(springX, [-0.5, 0.5], [20, -20]);
  const imageY = useTransform(springY, [-0.5, 0.5], [12, -12]);

  useEffect(() => {
    if (reduceMotion) return;

    const move = (e: PointerEvent) => {
      pointerX.set(e.clientX / window.innerWidth - 0.5);
      pointerY.set(e.clientY / window.innerHeight - 0.5);
    };

    window.addEventListener("pointermove", move);

    return () => window.removeEventListener("pointermove", move);
  }, [pointerX, pointerY, reduceMotion]);

  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 overflow-hidden pointer-events-none",
        className
      )}
    >
      <motion.div
        style={{
          x: imageX,
          y: imageY,
        }}
        className="absolute inset-0 scale-110"
      >
        {video ? (
          <video
            autoPlay
            muted
            loop
            playsInline
            poster={image}
            className="h-full w-full object-cover"
          >
            <source src={video} type="video/mp4" />
          </video>
        ) : (
          <motion.div
            initial={{ scale: 1.08 }}
            animate={
              reduceMotion
                ? { scale: 1 }
                : {
                    scale: 1.16,
                  }
            }
            transition={{
              duration: 35,
              repeat: Infinity,
              repeatType: "reverse",
              ease: "linear",
            }}
            className="absolute inset-0"
          >
            <Image
              src={image}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover brightness-[0.88] contrast-110 saturate-110"
            />
          </motion.div>
        )}
      </motion.div>

      <div className="absolute inset-0 bg-black/40" />

      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-slate-950/90" />

      <div className="absolute inset-0 bg-gradient-to-r from-sky-900/30 via-transparent to-indigo-900/20" />

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,transparent_20%,rgba(2,6,23,.45)_100%)]" />

      <svg
        className="absolute inset-0 h-full w-full opacity-[0.06]"
        viewBox="0 0 1200 600"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern
            id="dots"
            width="22"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.4" fill="white" />
          </pattern>
        </defs>

        <rect width="1200" height="600" fill="url(#dots)" />

        <g stroke="white" strokeOpacity=".25" fill="none">
          <ellipse cx="600" cy="300" rx="520" ry="240" />
          <ellipse cx="600" cy="300" rx="340" ry="240" />
          <ellipse cx="600" cy="300" rx="160" ry="240" />
          <ellipse cx="600" cy="300" rx="520" ry="120" />
          <line x1="80" y1="300" x2="1120" y2="300" />
        </g>
      </svg>

      {[...Array(24)].map((_, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            width: 3,
            height: 3,
            left: `${(i * 17) % 100}%`,
            top: `${(i * 31) % 100}%`,
          }}
          animate={{
            y: [0, -35, 0],
            opacity: [0.25, 0.9, 0.25],
          }}
          transition={{
            duration: 8 + (i % 8),
            repeat: Infinity,
            delay: i * 0.3,
            ease: "easeInOut",
          }}
        />
      ))}

      <motion.div
        className="absolute left-10 top-20 h-80 w-80 rounded-full bg-sky-500/20 blur-[170px]"
        animate={{
          y: [0, -30, 0],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
        }}
      />

      <motion.div
        className="absolute right-0 bottom-0 h-96 w-96 rounded-full bg-indigo-500/20 blur-[190px]"
        animate={{
          y: [0, 30, 0],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
        }}
      />

      <motion.div
        className="absolute top-0 -left-1/2 h-full w-1/2 rotate-12 bg-gradient-to-r from-transparent via-white/10 to-transparent blur-3xl"
        animate={{
          x: ["0%", "250%"],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "linear",
        }}
      />

      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-950 to-transparent" />
    </div>
  );
}

export const HeroBackground = memo(HeroBackgroundComponent);

export default HeroBackground;