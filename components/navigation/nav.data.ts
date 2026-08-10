import {
  Briefcase,
  FileCheck2,
  Headset,
  Hotel,
  MapPin,
  PhoneCall,
  Plane,
  Settings,
  ShieldCheck,
  UserCircle,
} from "lucide-react";
import type { NavAction, NavItem } from "./types";

export const NAV_ITEMS: NavItem[] = [
  {
    id: "flights",
    label: "Flights",
    href: "/flights/search",
    icon: Plane,
    megaMenu: {
      columns: [
        {
          heading: "Flight booking",
          links: [
            { label: "Search live offers", href: "/flights/search", icon: Plane },
            { label: "Request agent support", href: "/flight-request", icon: Headset },
          ],
        },
        {
          heading: "Related support",
          links: [
            { label: "Hotel inquiry", href: "/hotels", icon: Hotel },
            { label: "Visa assistance", href: "/visa-assistance", icon: FileCheck2 },
          ],
        },
      ],
      featured: {
        title: "Secure flight checkout",
        description: "Review live fare terms before starting Stripe Checkout.",
        href: "/flights/search",
        cta: "Search flights",
        gradient: "from-sky-500 to-brand-700",
        icon: ShieldCheck,
      },
    },
    mobileChildren: [
      { label: "Search live offers", href: "/flights/search", icon: Plane },
      { label: "Request agent support", href: "/flight-request", icon: Headset },
    ],
  },
  { id: "hotels", label: "Hotels", href: "/hotels", icon: Hotel },
  {
    id: "visa",
    label: "Visa & Documents",
    href: "/visa-assistance",
    icon: FileCheck2,
    mobileChildren: [
      { label: "Visa assistance", href: "/visa-assistance", icon: FileCheck2 },
      { label: "Start a saved trip", href: "/start-my-trip", icon: MapPin },
    ],
  },
  {
    id: "services",
    label: "Services",
    href: "/services",
    icon: Briefcase,
    mobileChildren: [
      { label: "All published services", href: "/services", icon: Briefcase },
      { label: "Travel consultation", href: "/consultation", icon: PhoneCall },
      { label: "Travel advisor", href: "/travel-advisor", icon: Headset },
    ],
  },
  { id: "about", label: "About", href: "/about", icon: UserCircle },
  { id: "contact", label: "Contact", href: "/contact", icon: PhoneCall },
];

export const NAV_ACTIONS: NavAction[] = [
  {
    id: "admin",
    label: "Admin",
    href: "/admin",
    icon: Settings,
    intent: "ghost",
    hideBelow: "lg",
    ariaLabel: "Admin dashboard",
  },
  {
    id: "portal",
    label: "User Portal",
    href: "/portal",
    icon: UserCircle,
    intent: "secondary",
    hideBelow: "md",
    ariaLabel: "Sign in to user portal",
  },
  {
    id: "consultation",
    label: "Book Consultation",
    href: "/consultation",
    icon: PhoneCall,
    intent: "primary",
    ariaLabel: "Request a travel consultation",
  },
];
