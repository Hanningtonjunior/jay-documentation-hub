"use client";

import { useEffect, useRef, useState, useCallback, type ReactNode, type CSSProperties } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import {
  ChevronDown, Plane, Star, MapPin, Compass, Globe,
  Building2, FileCheck, Users, Briefcase, BookOpen,
  Phone, Shield, Clock, Award, Navigation, Anchor,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type HeroVariant =
  | "home" | "flights" | "hotels" | "visa"
  | "travel-advisor" | "careers" | "blog" | "company" | "contact";

export interface HeroStat {
  value: number;
  label: string;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}

export interface HeroInfoCard {
  icon?: ReactNode;
  title: string;
  value: string;
  sub?: string;
}

export interface HeroCta {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface HeroProps {
  title: string;
  subtitle?: string;
  description?: string;
  backgroundImage?: string;
  backgroundVideo?: string;
  variant?: HeroVariant;
  primaryCta?: HeroCta;
  secondaryCta?: HeroCta;
  stats?: HeroStat[];
  infoCards?: HeroInfoCard[];
  showDecorations?: boolean;
  showScrollIndicator?: boolean;
  overlayOpacity?: number;
  height?: "full" | "large" | "medium";
  align?: "center" | "left";
  children?: ReactNode;
  className?: string;
}

// ---------------------------------------------------------------------------
// Variant config
// ---------------------------------------------------------------------------

interface VariantConfig {
  gradientStops: [string, string, string];
  accentHex: string;
  badge?: string;
  decorIcons: typeof Plane[];
}

const VARIANT_CONFIG: Record<HeroVariant, VariantConfig> = {
  home: {
    gradientStops: ["#0b1f5e", "#1b3fa0", "#2563eb"],
    accentHex: "#60a5fa",
    badge: "World-Class Travel Experiences",
    decorIcons: [Plane, Globe, Compass, Star, MapPin, Anchor],
  },
  flights: {
    gradientStops: ["#071628", "#0c2d5e", "#1e4d9a"],
    accentHex: "#93c5fd",
    badge: "Fly to 200+ Destinations",
    decorIcons: [Plane, Navigation, Globe, Compass],
  },
  hotels: {
    gradientStops: ["#12042a", "#2d1265", "#5b21b6"],
    accentHex: "#c4b5fd",
    badge: "Luxury Stays, Unmatched Comfort",
    decorIcons: [Building2, Star, MapPin, Compass],
  },
  visa: {
    gradientStops: ["#05172a", "#0a2d4a", "#0e4272"],
    accentHex: "#7dd3fc",
    badge: "Hassle-Free Visa Processing",
    decorIcons: [FileCheck, Shield, Globe, Star],
  },
  "travel-advisor": {
    gradientStops: ["#052018", "#0a3d2e", "#0d6e52"],
    accentHex: "#6ee7b7",
    badge: "Expert Guidance, Personalised Routes",
    decorIcons: [Compass, MapPin, Globe, Users],
  },
  careers: {
    gradientStops: ["#0c0c20", "#1a1a4e", "#2e2e80"],
    accentHex: "#a5b4fc",
    badge: "Shape the Future of Travel",
    decorIcons: [Briefcase, Star, Globe, Users],
  },
  blog: {
    gradientStops: ["#1a0a05", "#3d1c0a", "#7c3a10"],
    accentHex: "#fbbf24",
    badge: "Stories from Around the World",
    decorIcons: [BookOpen, MapPin, Compass, Star],
  },
  company: {
    gradientStops: ["#050f1f", "#0f2244", "#1a3a72"],
    accentHex: "#93c5fd",
    badge: "Trusted by Millions Worldwide",
    decorIcons: [Building2, Globe, Award, Shield],
  },
  contact: {
    gradientStops: ["#0a1628", "#12254a", "#1a3870"],
    accentHex: "#7dd3fc",
    badge: "We're Here to Help",
    decorIcons: [Phone, Globe, Clock, Compass],
  },
};

// ---------------------------------------------------------------------------
// Count-up hook
// ---------------------------------------------------------------------------

function useCountUp(
  target: number,
  { duration = 2200, decimals = 0, enabled = true }: { duration?: number; decimals?: number; enabled?: boolean } = {}
) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const startTime = performance.now();
    function tick(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setValue(parseFloat((eased * target).toFixed(decimals)));
      if (progress < 1) { rafRef.current = requestAnimationFrame(tick); }
      else { setValue(target); }
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); };
  }, [target, duration, decimals, enabled]);

  return value;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatItem({ stat }: { stat: HeroStat }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const count = useCountUp(stat.value, { duration: 2200, decimals: stat.decimals ?? 0, enabled: isInView });
  const formatted = stat.decimals && stat.decimals > 0
    ? count.toFixed(stat.decimals)
    : Math.round(count).toLocaleString();

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="flex flex-col items-center text-center"
    >
      <span className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-none">
        {stat.prefix ?? ""}{formatted}{stat.suffix ?? ""}
      </span>
      <span className="mt-1.5 text-xs text-white/70 font-semibold uppercase tracking-widest">{stat.label}</span>
    </motion.div>
  );
}

function GlassCard({ card, delay }: { card: HeroInfoCard; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ delay, duration: 0.5, ease: "easeOut" }}
      style={{
        backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
        background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)",
      }}
      className="rounded-2xl px-4 py-3 flex items-center gap-3 shadow-xl"
    >
      {card.icon && (
        <div className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.18)" }}>
          <span className="text-white [&>svg]:w-4 [&>svg]:h-4">{card.icon}</span>
        </div>
      )}
      <div>
        <p className="text-white/60 text-xs font-medium leading-none mb-0.5">{card.title}</p>
        <p className="text-white font-bold text-sm leading-tight">{card.value}</p>
        {card.sub && <p className="text-white/50 text-xs leading-none mt-0.5">{card.sub}</p>}
      </div>
    </motion.div>
  );
}

function FloatDecor({ Icon, style, delay, size = 24, rotateRange = [-8, 8] as [number, number] }: {
  Icon: typeof Plane; style: CSSProperties; delay: number; size?: number; rotateRange?: [number, number];
}) {
  return (
    <motion.div className="absolute pointer-events-none select-none" style={style}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: [0, 0.18, 0.12, 0.18], scale: [0.6, 1, 1, 1], y: [0, -14, 0, 14, 0], rotate: [rotateRange[0], rotateRange[1], rotateRange[0]] }}
      transition={{ duration: 8, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      <Icon width={size} height={size} color="white" strokeWidth={1.2}
        style={{ filter: "drop-shadow(0 0 8px rgba(147,197,253,0.5))" }} />
    </motion.div>
  );
}

const DECOR_PLACEMENTS = [
  { style: { top: "12%", left: "6%", transform: "rotate(-20deg)" }, delay: 0, size: 36, rotateRange: [-25, -10] as [number, number] },
  { style: { top: "22%", right: "8%", transform: "rotate(15deg)" }, delay: 1.2, size: 28, rotateRange: [10, 25] as [number, number] },
  { style: { top: "55%", left: "3%", transform: "rotate(5deg)" }, delay: 0.6, size: 20, rotateRange: [0, 12] as [number, number] },
  { style: { top: "70%", right: "5%", transform: "rotate(-10deg)" }, delay: 1.8, size: 22, rotateRange: [-15, 0] as [number, number] },
  { style: { top: "8%", right: "22%", transform: "rotate(0deg)" }, delay: 2.4, size: 18, rotateRange: [-5, 10] as [number, number] },
  { style: { top: "40%", left: "12%", transform: "rotate(-30deg)" }, delay: 3, size: 16, rotateRange: [-35, -20] as [number, number] },
];

function CtaButton({ cta, variant, accent }: { cta: HeroCta; variant: "primary" | "ghost"; accent: string }) {
  const handleClick = useCallback(() => {
    if (cta.onClick) cta.onClick();
    else if (cta.href) { window.location.href = cta.href; }
  }, [cta]);

  if (variant === "primary") {
    return (
      <motion.button whileHover={{ scale: 1.03, boxShadow: `0 8px 30px ${accent}55` }} whileTap={{ scale: 0.97 }}
        onClick={handleClick}
        className="relative px-8 py-3.5 rounded-full text-sm font-bold tracking-wide text-white overflow-hidden cursor-pointer"
        style={{ background: `linear-gradient(135deg, ${accent}dd, ${accent})` }}>
        <span className="relative z-10">{cta.label}</span>
      </motion.button>
    );
  }
  return (
    <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={handleClick}
      className="px-8 py-3.5 rounded-full text-sm font-bold tracking-wide border cursor-pointer"
      style={{ borderColor: "rgba(255,255,255,0.35)", color: "rgba(255,255,255,0.9)", backdropFilter: "blur(8px)", background: "rgba(255,255,255,0.08)" }}>
      {cta.label}
    </motion.button>
  );
}

// ---------------------------------------------------------------------------
// Main Hero
// ---------------------------------------------------------------------------

export function Hero({
  title, subtitle, description,
  backgroundImage, backgroundVideo,
  variant = "home",
  primaryCta, secondaryCta,
  stats, infoCards,
  showDecorations = true,
  showScrollIndicator = true,
  overlayOpacity = 0.72,
  height = "full",
  align = "center",
  children, className = "",
}: HeroProps) {
  const cfg = VARIANT_CONFIG[variant];
  const hasBackground = !!(backgroundImage || backgroundVideo);
  const heightClass = height === "full" ? "min-h-screen" : height === "large" ? "min-h-[80vh]" : "min-h-[60vh]";
  const alignClass = align === "left" ? "items-start text-left" : "items-center text-center";
  const contentAlignClass = align === "left" ? "mx-0" : "mx-auto";

  const heroRef = useRef<HTMLDivElement>(null);
  const isHeroVisible = useInView(heroRef, { once: true, margin: "-50px" });

  return (
    <div ref={heroRef} className={`relative w-full ${heightClass} flex flex-col overflow-hidden ${className}`}>
      {/* Background */}
      <div className="absolute inset-0 z-0">
        {backgroundVideo ? (
          <video className="absolute inset-0 w-full h-full object-cover" src={backgroundVideo} autoPlay muted loop playsInline />
        ) : backgroundImage ? (
          <img className="absolute inset-0 w-full h-full object-cover" src={backgroundImage} alt="" />
        ) : (
          <div className="absolute inset-0" style={{ background: `linear-gradient(145deg, ${cfg.gradientStops[0]} 0%, ${cfg.gradientStops[1]} 50%, ${cfg.gradientStops[2]} 100%)` }} />
        )}
      </div>

      {/* Gradient overlay */}
      {hasBackground && (
        <div className="absolute inset-0 z-10">
          <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${cfg.gradientStops[0]}ee 0%, ${cfg.gradientStops[1]}cc 45%, ${cfg.gradientStops[2]}88 100%)`, opacity: overlayOpacity }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.2) 40%, transparent 70%)" }} />
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 30% 60%, ${cfg.gradientStops[1]}44 0%, transparent 60%)` }} />
        </div>
      )}

      {/* Floating decorations */}
      {showDecorations && (
        <div className="absolute inset-0 z-10 overflow-hidden">
          {cfg.decorIcons.slice(0, 6).map((Icon, i) => {
            const p = DECOR_PLACEMENTS[i % DECOR_PLACEMENTS.length];
            return <FloatDecor key={i} Icon={Icon} style={p.style} delay={p.delay} size={p.size} rotateRange={p.rotateRange} />;
          })}
        </div>
      )}

      {/* Main content */}
      <div className={`relative z-20 flex flex-col flex-1 ${alignClass} justify-center px-6 sm:px-12 lg:px-24 py-24`}>
        <div className={`w-full max-w-4xl ${contentAlignClass}`}>
          {/* Badge */}
          {cfg.badge && (
            <motion.div initial={{ opacity: 0, y: -12 }} animate={isHeroVisible ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5 }} className="mb-5 inline-flex">
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest border"
                style={{ background: `${cfg.accentHex}22`, borderColor: `${cfg.accentHex}55`, color: cfg.accentHex, backdropFilter: "blur(8px)" }}>
                <span className="w-1.5 h-1.5 rounded-full inline-block animate-pulse" style={{ background: cfg.accentHex }} />
                {cfg.badge}
              </span>
            </motion.div>
          )}

          {subtitle && (
            <motion.p initial={{ opacity: 0, y: 10 }} animate={isHeroVisible ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.1, duration: 0.5 }}
              className="text-sm sm:text-base font-semibold uppercase tracking-[0.25em] mb-3" style={{ color: cfg.accentHex }}>
              {subtitle}
            </motion.p>
          )}

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={isHeroVisible ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.15, duration: 0.65, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-white leading-[1.08] tracking-tight mb-5"
            style={{ textShadow: "0 2px 24px rgba(0,0,0,0.35)" }}>
            {title}
          </motion.h1>

          {description && (
            <motion.p initial={{ opacity: 0, y: 14 }} animate={isHeroVisible ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.28, duration: 0.55 }}
              className="text-base sm:text-lg text-white/75 leading-relaxed max-w-2xl mb-8"
              style={{ textShadow: "0 1px 8px rgba(0,0,0,0.3)" }}>
              {description}
            </motion.p>
          )}

          {(primaryCta || secondaryCta) && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={isHeroVisible ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.38, duration: 0.55 }}
              className={`flex flex-wrap gap-3 mb-10 ${align === "center" ? "justify-center" : "justify-start"}`}>
              {primaryCta && <CtaButton cta={primaryCta} variant="primary" accent={cfg.accentHex} />}
              {secondaryCta && <CtaButton cta={secondaryCta} variant="ghost" accent={cfg.accentHex} />}
            </motion.div>
          )}
          {children}
        </div>

        {/* Stats */}
        {stats && stats.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={isHeroVisible ? { opacity: 1 } : {}} transition={{ delay: 0.5, duration: 0.6 }}
            className={`w-full max-w-4xl ${contentAlignClass} mt-auto pt-10`}>
            <div className="w-full flex flex-wrap justify-center gap-8 py-6 px-8 rounded-2xl"
              style={{ backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}>
              {stats.map((stat, i) => (
                <div key={i} className="flex items-center gap-8">
                  <StatItem stat={stat} />
                  {i < stats.length - 1 && <div className="w-px h-10 bg-white/20 hidden sm:block" />}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Glass info cards */}
      {infoCards && infoCards.length > 0 && (
        <div className="absolute bottom-16 left-6 sm:left-10 z-30 flex flex-col gap-2">
          {infoCards.map((card, i) => <GlassCard key={i} card={card} delay={0.6 + i * 0.15} />)}
        </div>
      )}

      {/* Scroll indicator */}
      {showScrollIndicator && (
        <motion.div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 cursor-pointer z-30"
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.6 }}
          onClick={() => window.scrollBy({ top: window.innerHeight * 0.9, behavior: "smooth" })}>
          <motion.span className="text-white/60 text-xs font-semibold uppercase tracking-[0.2em]"
            animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}>
            Explore
          </motion.span>
          {[0, 1, 2].map(i => (
            <motion.div key={i} animate={{ y: [0, 4, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.4, delay: i * 0.18, repeat: Infinity, ease: "easeInOut" }}>
              <ChevronDown width={16} height={16} style={{ color: cfg.accentHex }} strokeWidth={2.5} />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Accent bottom line */}
      <motion.div className="absolute bottom-0 left-0 right-0 z-20 h-[3px]"
        style={{ background: `linear-gradient(90deg, transparent, ${cfg.accentHex}, transparent)` }}
        initial={{ scaleX: 0, opacity: 0 }} animate={isHeroVisible ? { scaleX: 1, opacity: 0.6 } : {}}
        transition={{ delay: 0.8, duration: 1.2, ease: "easeOut" }} />
    </div>
  );
}

export default Hero;
