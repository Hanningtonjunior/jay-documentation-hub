import {
  Plane,
  Hotel,
  FileCheck2,
  Users,
  Globe2,
  Headset,
  Star,
  Building2,
  ShieldCheck,
  CalendarDays,
  Sparkles,
  Briefcase,
  Package,
  PhoneCall,
} from "lucide-react";

import type {
  FloatingCard,
  FlightNode,
  HeroContentConfig,
  HeroStat,
  HeroVariant,
  SearchTab,
  TrustBadge,
} from "./hero.types";

export const HERO_CONTENT: Record<HeroVariant, HeroContentConfig> = {
  home: {
    eyebrow: "Jay Documentation Hub",
    headline: "Travel Beyond Borders",
    secondaryLines: ["Flights.", "Hotels.", "Visas.", "Travel Advisors."],
    description:
      "Flights, hotels, visa assistance, travel documentation and expert advisors all in one trusted platform.",
    ctas: [
      { label: "Book Consultation", href: "#consultation", intent: "primary", icon: PhoneCall },
      { label: "Search Flights", href: "#search", intent: "secondary", icon: Plane },
      { label: "Explore Destinations", href: "#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  flights: {
    eyebrow: "Global Flight Network",
    headline: "Fly Smarter, Everywhere",
    secondaryLines: ["Economy.", "Business.", "First Class.", "Private."],
    description:
      "Compare fares across 600+ airlines and book seamless journeys with real human support every step of the way.",
    ctas: [
      { label: "Search Flights", href: "#search", intent: "primary", icon: Plane },
      { label: "Book Consultation", href: "#consultation", intent: "secondary", icon: PhoneCall },
      { label: "Explore Destinations", href: "#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  hotels: {
    eyebrow: "Stays Worth Remembering",
    headline: "Sleep Somewhere Stunning",
    secondaryLines: ["Resorts.", "Boutiques.", "Villas.", "Suites."],
    description:
      "Unlock 2M+ handpicked properties with exclusive member rates, instant confirmation and concierge care.",
    ctas: [
      { label: "Find Hotels", href: "#search", intent: "primary", icon: Hotel },
      { label: "Book Consultation", href: "#consultation", intent: "secondary", icon: PhoneCall },
      { label: "Explore Destinations", href: "#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  visa: {
    eyebrow: "Visa & Documentation",
    headline: "Borders Made Effortless",
    secondaryLines: ["Tourist.", "Business.", "Student.", "Work."],
    description:
      "Expert visa assistance and travel documentation for 190+ countries with a 98% approval success rate.",
    ctas: [
      { label: "Start Application", href: "#search", intent: "primary", icon: FileCheck2 },
      { label: "Book Consultation", href: "#consultation", intent: "secondary", icon: PhoneCall },
      { label: "Explore Destinations", href: "#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  advisor: {
    eyebrow: "Personal Travel Advisors",
    headline: "Your Journey, Curated",
    secondaryLines: ["Plan.", "Personalize.", "Perfect.", "Depart."],
    description:
      "Work one-on-one with seasoned advisors who design itineraries around your taste, budget and ambitions.",
    ctas: [
      { label: "Book Consultation", href: "#consultation", intent: "primary", icon: PhoneCall },
      { label: "Meet Advisors", href: "#advisors", intent: "secondary", icon: Users },
      { label: "Explore Destinations", href: "#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  contact: {
    eyebrow: "We're Here Around The Clock",
    headline: "Let's Plan Together",
    secondaryLines: ["Call.", "Chat.", "Email.", "Visit."],
    description:
      "Reach our travel specialists any time, any day. Real people, real answers, 24/7 support worldwide.",
    ctas: [
      { label: "Book Consultation", href: "#consultation", intent: "primary", icon: PhoneCall },
      { label: "Start Live Chat", href: "#chat", intent: "secondary", icon: Headset },
      { label: "Explore Destinations", href: "#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
};

export const TRUST_BADGES: TrustBadge[] = [
  {
    id: "rating",
    value: 4.9,
    decimals: 1,
    prefix: "★★★★★",
    label: "Rating",
    icon: Star,
  },
  { id: "airlines", value: 600, suffix: "+", label: "Airlines", icon: Plane },
  { id: "hotels", value: 2, suffix: "M+", label: "Hotels", icon: Hotel },
  { id: "success", value: 98, suffix: "%", label: "Success Rate", icon: ShieldCheck },
  { id: "support", value: 24, suffix: "/7", label: "Support", animate: false, icon: Headset },
];

export const HERO_STATS: HeroStat[] = [
  { id: "countries", value: 190, suffix: "+", label: "Countries Served", icon: Globe2 },
  { id: "travellers", value: 2, suffix: "M+", label: "Happy Travellers", icon: Users },
  { id: "success", value: 98, suffix: "%", label: "Success Rate", icon: ShieldCheck },
  { id: "experience", value: 15, suffix: "+", label: "Years Experience", icon: Briefcase },
];

export const FLOATING_CARDS: FloatingCard[] = [
  {
    id: "flights",
    title: "Flights",
    subtitle: "600 Airlines",
    icon: Plane,
    position: "left-[-1.5rem] top-[14%]",
    delay: 0,
    accent: "from-sky-400/30 to-blue-600/20",
  },
  {
    id: "hotels",
    title: "Hotels",
    subtitle: "2M Properties",
    icon: Building2,
    position: "right-[-1rem] top-[8%]",
    delay: 0.8,
    accent: "from-violet-400/30 to-fuchsia-600/20",
  },
  {
    id: "visa",
    title: "Visa",
    subtitle: "190 Countries",
    icon: FileCheck2,
    position: "left-[2%] bottom-[12%]",
    delay: 1.4,
    accent: "from-emerald-400/30 to-teal-600/20",
  },
  {
    id: "advisor",
    title: "Travel Advisor",
    subtitle: "Available 24/7",
    icon: Headset,
    position: "right-[1%] bottom-[18%]",
    delay: 2,
    accent: "from-amber-400/30 to-orange-600/20",
  },
];

export const SEARCH_TABS: SearchTab[] = [
  { id: "flights", label: "Flights", icon: Plane },
  { id: "hotels", label: "Hotels", icon: Hotel },
  { id: "visa", label: "Visa", icon: FileCheck2 },
  { id: "packages", label: "Packages", icon: Package },
];

/** Flight network rendered by HeroFlightPath. Coordinates are in a 100x60 viewbox. */
export const FLIGHT_NODES: FlightNode[] = [
  { id: "uga", city: "Uganda", x: 12, y: 44 },
  { id: "kwt", city: "Kuwait", x: 40, y: 26 },
  { id: "dxb", city: "Dubai", x: 56, y: 34 },
  { id: "ist", city: "Istanbul", x: 70, y: 16 },
  { id: "bkk", city: "Bangkok", x: 90, y: 40 },
];

export const HERO_ICONS = {
  CalendarDays,
  Sparkles,
  Users,
  Globe2,
};
