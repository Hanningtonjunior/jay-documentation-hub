"use client";

import { memo } from "react";

import { HeroBackground } from "./HeroBackground";
import { HeroCards } from "./HeroCards";
import { HeroContent } from "./HeroContent";
import { HeroFlightPath } from "./HeroFlightPath";
import { HeroSearch } from "./HeroSearch";
import { HeroStats } from "./HeroStats";
import { HERO_CONTENT } from "./hero.data";
import type { HeroProps } from "./hero.types";
import { cn } from "@/lib/utils";

const DEFAULT_IMAGE = "/hero-bg.jpg";

function HeroComponent({
  variant = "home",
  backgroundImage = DEFAULT_IMAGE,
  backgroundVideo,
  showSearch = true,
  showCards = true,
  showFlightPath = true,
  showStats = true,
  className,
}: HeroProps) {
  const content = HERO_CONTENT[variant];

  return (
    <section
      aria-label={`${content.eyebrow} hero`}
      className={cn(
        "relative isolate flex min-h-screen w-full flex-col justify-center overflow-hidden bg-slate-950",
        className,
      )}
    >
      <HeroBackground image={backgroundImage} video={backgroundVideo} />

      {showCards && <HeroCards />}

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 pb-16 pt-28 sm:px-8 lg:gap-14 lg:pb-24 lg:pt-32">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-10">
          <HeroContent content={content} />

          {showFlightPath && (
            <div className="relative">
              <div className="relative mx-auto aspect-[5/3] w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/15 bg-white/5 p-2 shadow-[0_40px_100px_-40px_rgba(2,6,23,0.9)] backdrop-blur-md">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(89,159,255,0.25),transparent_55%)]" />
                <HeroFlightPath className="relative" />
              </div>
            </div>
          )}
        </div>
  




        {showSearch && (
          <div className="mx-auto w-full max-w-5xl">
            <HeroSearch />
          </div>
        )}

        {showStats && <HeroStats className="mx-auto w-full max-w-5xl" />}
      </div>
    </section>
  );
}

export const Hero = memo(HeroComponent);
export default Hero;
