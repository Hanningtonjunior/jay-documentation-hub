"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";

import { FLIGHT_NODES } from "./hero.data";
import { cn } from "@/lib/utils";

interface HeroFlightPathProps {
  className?: string;
}

const VIEW_W = 100;
const VIEW_H = 60;

/** Build a smooth poly-curve connecting the flight nodes. */
function buildPath(): string {
  const nodes = FLIGHT_NODES;
  if (nodes.length === 0) return "";
  let d = `M ${nodes[0].x} ${nodes[0].y}`;
  for (let i = 1; i < nodes.length; i += 1) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const midX = (prev.x + curr.x) / 2;
    const arc = Math.min(prev.y, curr.y) - 10;
    d += ` Q ${midX} ${arc} ${curr.x} ${curr.y}`;
  }
  return d;
}

function HeroFlightPathComponent({ className }: HeroFlightPathProps) {
  const reduceMotion = useReducedMotion();
  const pathRef = useRef<SVGPathElement | null>(null);
  const d = useMemo(buildPath, []);

  const planeX = useMotionValue(FLIGHT_NODES[0]?.x ?? 0);
  const planeY = useMotionValue(FLIGHT_NODES[0]?.y ?? 0);
  const planeRot = useMotionValue(0);
  const [ready, setReady] = useState(false);

  useAnimationFrame((t) => {
    const path = pathRef.current;
    if (!path) return;
    const len = path.getTotalLength();
    if (len === 0) return;

    const cycle = reduceMotion ? 0.25 : (t / 9000) % 1;
    const point = path.getPointAtLength(cycle * len);
    const ahead = path.getPointAtLength(Math.min(cycle + 0.01, 1) * len);
    const angle = (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;

    planeX.set(point.x);
    planeY.set(point.y);
    planeRot.set(angle);
    if (!ready) setReady(true);
  });

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
      className={cn("pointer-events-none h-full w-full", className)}
    >
      <defs>
        <linearGradient id="flight-route" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8ec2ff" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#599fff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#f0c45a" stopOpacity="0.9" />
        </linearGradient>
        <filter id="flight-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="0.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Base dashed route */}
      <path
        d={d}
        fill="none"
        stroke="url(#flight-route)"
        strokeWidth={0.5}
        strokeLinecap="round"
        strokeDasharray="1.6 2"
        opacity={0.7}
      />

      {/* Animated drawing overlay */}
      <motion.path
        ref={pathRef}
        d={d}
        fill="none"
        stroke="url(#flight-route)"
        strokeWidth={0.7}
        strokeLinecap="round"
        filter="url(#flight-glow)"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 2.4, ease: "easeInOut" }}
      />

      {/* City nodes */}
      {FLIGHT_NODES.map((node, i) => (
        <g key={node.id}>
          {!reduceMotion && (
            <motion.circle
              cx={node.x}
              cy={node.y}
              r={1.2}
              fill="#599fff"
              initial={{ opacity: 0.6, scale: 1 }}
              animate={{ opacity: [0.6, 0, 0.6], scale: [1, 3, 1] }}
              transition={{ duration: 3, delay: i * 0.4, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          <circle cx={node.x} cy={node.y} r={0.9} fill="#ffffff" />
          <circle cx={node.x} cy={node.y} r={1.6} fill="none" stroke="#ffffff" strokeWidth={0.25} opacity={0.6} />
          <text
            x={node.x}
            y={node.y - 2.6}
            textAnchor="middle"
            className="fill-white"
            style={{ fontSize: 2.2, fontWeight: 600, letterSpacing: 0.1 }}
            opacity={0.85}
          >
            {node.city}
          </text>
        </g>
      ))}

      {/* Travelling airplane */}
      <motion.g
        style={{ x: planeX, y: planeY, rotate: planeRot }}
        opacity={ready ? 1 : 0}
      >
        <g transform="translate(-1.6 -1.6) scale(0.13)">
          <circle cx="12" cy="12" r="13" fill="#0f48e1" opacity="0.25" />
          <path
            d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"
            fill="#ffffff"
            stroke="#0f48e1"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        </g>
      </motion.g>
    </svg>
  );
}

export const HeroFlightPath = memo(HeroFlightPathComponent);
export default HeroFlightPath;
