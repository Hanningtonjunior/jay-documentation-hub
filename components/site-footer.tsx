import Link from "next/link";
import { Logo } from "@/components/logo";
import { company, navItems } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="border-t bg-accent text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Logo className="text-white [&_p]:text-white" />
          <p className="mt-4 max-w-md text-sm leading-6 text-blue-100">
            Travel documentation, booking support and consultation services for travelers and expatriates across Uganda,
            Kuwait, UAE, East Africa and GCC countries.
          </p>
        </div>
        <div>
          <h2 className="font-semibold">Quick Links</h2>
          <div className="mt-4 grid gap-2">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className="text-sm text-blue-100 hover:text-white">
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-5 grid gap-2 border-t border-white/10 pt-4">
            {[
              ["/policies", "Policy & consumer information centre"],
              ["/policies/privacy", "Privacy Policy"],
              ["/policies/terms", "Terms of Service"],
              ["/policies/cancellation-changes-refunds", "Cancellation & Refund Policy"]
            ].map(([href, label]) => (
              <Link key={href} href={href} className="text-sm text-blue-100 hover:text-white">
                {label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-semibold">Contact</h2>
          <div className="mt-4 space-y-2 text-sm text-blue-100">
            <p>{company.email}</p>
            <p>WhatsApp: {company.whatsapp}</p>
            <p>{company.tagline}</p>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-blue-100">
        © {new Date().getFullYear()} {company.name}. All rights reserved.
      </div>
    </footer>
  );
}
