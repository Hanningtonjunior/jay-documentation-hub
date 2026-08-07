import Image from "next/image";
import Link from "next/link";
import { company } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-3", className)} aria-label={company.name}>
      <Image src="/jay-logo.png" alt={company.name} width={compact ? 46 : 62} height={compact ? 46 : 62} priority />
      {!compact ? (
        <div className="leading-tight">
          <p className="text-lg font-bold text-accent">{company.name}</p>
          <p className="text-xs text-slate-500">{company.tagline}</p>
        </div>
      ) : null}
    </Link>
  );
}
