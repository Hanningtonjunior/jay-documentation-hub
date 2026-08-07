import Image from "next/image";
import { SectionHeading } from "@/components/section-heading";
import { company } from "@/lib/constants";

export const metadata = {
  title: "About"
};

export default function AboutPage() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-lg border bg-white p-6 shadow-soft">
          <Image src="/jay-logo.png" alt={company.name} width={900} height={506} className="h-auto w-full rounded-md" />
        </div>
        <div>
          <SectionHeading eyebrow="About" title="Built for travelers who need clarity before takeoff" />
          <div className="mt-8 space-y-5 text-base leading-8 text-slate-600">
            <p>
              Jay Documentation Hub exists to make travel documentation easier to understand, organize and act on. The
              team supports travelers, families and expatriates moving between Uganda, Kuwait, UAE, East Africa and GCC
              countries.
            </p>
            <p>
              Our mission is helping travelers navigate documentation and travel with confidence. From visa preparation
              to flight requests, hotel reservations, airport transfers and residency guidance, we bring the details into
              one trustworthy workflow.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
