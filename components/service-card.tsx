import Link from "next/link";
import type { ComponentType } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Service = {
  title: string;
  description: string;
  pricing: string;
  turnaround?: string | null;
  ctaHref?: string;
  ctaLabel?: string;
  icon: ComponentType<{ className?: string }>;
};

export function ServiceCard({ service, detailed = false }: { service: Service; detailed?: boolean }) {
  const Icon = service.icon;

  return (
    <Card className="h-full transition hover:-translate-y-1 hover:shadow-soft">
      <CardHeader>
        <div className="flex h-11 w-11 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <CardTitle>{service.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-slate-600">{service.description}</p>
        {service.turnaround ? <p className="mt-3 text-xs font-medium text-slate-500">Typical turnaround: {service.turnaround}</p> : null}
        {detailed ? (
          <div className="mt-5 flex items-center justify-between gap-4">
            <span className="text-sm font-semibold text-accent">{service.pricing}</span>
            <Button asChild size="sm">
              <Link href={service.ctaHref || "/contact"}>{service.ctaLabel || "Inquire"}</Link>
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
