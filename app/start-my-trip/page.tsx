import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { StartMyTripClient } from "@/components/trips/start-my-trip-client";
import { getCurrentUser } from "@/lib/auth";

export default async function StartMyTripPage() {
  if (!(await getCurrentUser())) redirect("/portal/login?next=/start-my-trip");
  return <section className="bg-muted px-4 py-12 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><Badge>Jay Trip Assistant</Badge><h1 className="mt-4 text-3xl font-bold text-accent">Start My Trip</h1><p className="mt-2 text-slate-600">Share your travel information once, then manage visa documentation, insurance and bookings in one place.</p><div className="mt-8"><StartMyTripClient /></div></div></section>;
}
