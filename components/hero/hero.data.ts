import {
  Plane,
  Hotel,
  FileCheck2,
  Users,
  Globe2,
  Headset,
  Building2,
  CalendarDays,
  Sparkles,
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
      "Flights, hotels, visa assistance, travel documentation and travel advisors in one place.",
    ctas: [
      { label: "Book Consultation", href: "/consultation", intent: "primary", icon: PhoneCall },
      { label: "Search Flights", href: "/flights/search", intent: "secondary", icon: Plane },
      { label: "Explore Destinations", href: "/#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  flights: {
    eyebrow: "Global Flight Network",
    headline: "Fly Smarter, Everywhere",
    secondaryLines: ["Economy.", "Business.", "First Class.", "Private."],
    description:
      "Search airline offers, review fare terms before you book, and get support when needed.",
    ctas: [
      { label: "Search Flights", href: "/flights/search", intent: "primary", icon: Plane },
      { label: "Book Consultation", href: "/consultation", intent: "secondary", icon: PhoneCall },
      { label: "Explore Destinations", href: "/#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  hotels: {
    eyebrow: "Stays Worth Remembering",
    headline: "Sleep Somewhere Stunning",
    secondaryLines: ["Resorts.", "Boutiques.", "Villas.", "Suites."],
    description:
      "Tell us your dates, guests and budget and we will help find stays that fit. Confirmation depends on the property or supplier.",
    ctas: [
      { label: "Find Hotels", href: "/hotels", intent: "primary", icon: Hotel },
      { label: "Book Consultation", href: "/consultation", intent: "secondary", icon: PhoneCall },
      { label: "Explore Destinations", href: "/#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  visa: {
    eyebrow: "Visa & Documentation",
    headline: "Borders Made Effortless",
    secondaryLines: ["Tourist.", "Business.", "Student.", "Work."],
    description:
      "Visa documentation guidance and application assistance. Decisions are made by the relevant authorities and approval cannot be guaranteed.",
    ctas: [
      { label: "Start Application", href: "/start-my-trip", intent: "primary", icon: FileCheck2 },
      { label: "Book Consultation", href: "/consultation", intent: "secondary", icon: PhoneCall },
      { label: "Visa Assistance", href: "/visa-assistance", intent: "ghost", icon: Globe2 },
    ],
  },
  advisor: {
    eyebrow: "Personal Travel Advisors",
    headline: "Your Journey, Curated",
    secondaryLines: ["Plan.", "Personalize.", "Perfect.", "Depart."],
    description:
      "Work one-on-one with a travel advisor to plan an itinerary around your taste, budget and ambitions.",
    ctas: [
      { label: "Book Consultation", href: "/consultation", intent: "primary", icon: PhoneCall },
      { label: "Meet Advisors", href: "/travel-advisor", intent: "secondary", icon: Users },
      { label: "Explore Destinations", href: "/#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
  contact: {
    eyebrow: "Contact Jay Documentation Hub",
    headline: "Let's Plan Together",
    secondaryLines: ["Call.", "Chat.", "Email.", "Visit."],
    description:
      "Send your request to the travel team for itinerary, document and booking support.",
    ctas: [
      { label: "Book Consultation", href: "/consultation", intent: "primary", icon: PhoneCall },
      { label: "Contact Support", href: "/contact", intent: "secondary", icon: Headset },
      { label: "Explore Destinations", href: "/#destinations", intent: "ghost", icon: Globe2 },
    ],
  },
};

export const TRUST_BADGES: TrustBadge[] = [];

export const HERO_STATS: HeroStat[] = [];

export const FLOATING_CARDS: FloatingCard[] = [
  {
    id: "flights",
    title: "Flights",
    subtitle: "Flight offer search",
    icon: Plane,
    position: "left-[-1.5rem] top-[14%]",
    delay: 0,
    accent: "from-sky-400/30 to-blue-600/20",
  },
  {
    id: "hotels",
    title: "Hotels",
    subtitle: "Request support",
    icon: Building2,
    position: "right-[-1rem] top-[8%]",
    delay: 0.8,
    accent: "from-violet-400/30 to-fuchsia-600/20",
  },
  {
    id: "visa",
    title: "Visa",
    subtitle: "Document guidance",
    icon: FileCheck2,
    position: "left-[2%] bottom-[12%]",
    delay: 1.4,
    accent: "from-emerald-400/30 to-teal-600/20",
  },
  {
    id: "advisor",
    title: "Travel Advisor",
    subtitle: "Trip planning",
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
  { id: "packages", label: "Services", icon: Package },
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
