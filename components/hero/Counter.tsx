"use client";

import { memo, useEffect, useRef } from "react";
import {
  animate,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  motion,
} from "framer-motion";

interface CounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Optional compact formatting (e.g. 2000000 -> 2M). */
  duration?: number;
  className?: string;
}

function CounterComponent({
  value,
  decimals = 0,
  prefix,
  suffix,
  duration = 1.8,
  className,
}: CounterProps) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => latest.toFixed(decimals));

  useEffect(() => {
    if (!inView) return;
    if (reduceMotion) {
      count.set(value);
      return;
    }
    const controls = animate(count, value, { duration, ease: "easeOut" });
    return () => controls.stop();
  }, [inView, value, duration, count, reduceMotion]);

  return (
    <span ref={ref} className={className}>
      {prefix ? <span aria-hidden="true">{prefix} </span> : null}
      <motion.span>{rounded}</motion.span>
      {suffix}
    </span>
  );
}

export const Counter = memo(CounterComponent);
export default Counter;
