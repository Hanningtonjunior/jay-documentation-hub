import {
  Plane,
  Hotel,
  FileCheck2,
  Users,
  Globe2,
  Headset,
  MapPin,
  CreditCard,
  ShieldCheck,
  Star,
  Building2,
  Briefcase,
  GraduationCap,
  HeartPulse,
  Palmtree,
  Mountain,
  Ship,
  Sparkles,
  PhoneCall,
  CalendarDays,
  UserCircle,
  Settings,
  Package,
} from "lucide-react";

import type { NavItem, NavAction } from "./types";

export const NAV_ITEMS: NavItem[] = [
  {
    id: "flights",
    label: "Flights",
    href: "/flights",
    icon: Plane,
    megaMenu: {
      columns: [
        {
          heading: "Book Flights",
          links: [
            { label: "Search Flights", href: "/flights/search", icon: Plane, description: "Compare 600+ airlines worldwide" },
            { label: "Round Trip", href: "/flights/round-trip", icon: CalendarDays, description: "Outbound and return in one booking" },
            { label: "One Way", href: "/flights/one-way", icon: MapPin, description: "Flexible single-leg journeys" },
            { label: "Multi-City", href: "/flights/multi-city", icon: Globe2, description: "Multiple stops, one itinerary" },
          ],
        },
        {
          heading: "Travel Class",
          links: [
            { label: "Economy", href: "/flights/economy", icon: CreditCard, description: "Best value fares" },
            { label: "Business Class", href: "/flights/business", icon: Briefcase, description: "Premium comfort & service" },
            { label: "First Class", href: "/flights/first-class", icon: Star, description: "Ultimate luxury in the sky" },
            { label: "Group Bookings", href: "/flights/group", icon: Users, description: "10+ passengers special rates" },
          ],
        },
        {
          heading: "Popular Routes",
          links: [
            { label: "Entebbe → Dubai", href: "/flights/ebb-dxb", icon: Plane, badge: "Popular" },
            { label: "Entebbe → Istanbul", href: "/flights/ebb-ist", icon: Plane, badge: "New" },
            { label: "Entebbe → London", href: "/flights/ebb-lhr", icon: Plane },
            { label: "Entebbe → Bangkok", href: "/flights/ebb-bkk", icon: Plane },
          ],
        },
      ],
      featured: {
        title: "Last-Minute Deals",
        description: "Save up to 40% on flights departing this week. Limited seats available.",
        href: "/flights/deals",
        cta: "View Deals",
        gradient: "from-sky-500 to-brand-700",
        icon: Sparkles,
      },
    },
    mobileChildren: [
      { label: "Search Flights", href: "/flights/search", icon: Plane },
      { label: "Round Trip", href: "/flights/round-trip", icon: CalendarDays },
      { label: "Business Class", href: "/flights/business", icon: Briefcase },
      { label: "First Class", href: "/flights/first-class", icon: Star },
      { label: "Group Bookings", href: "/flights/group", icon: Users },
    ],
  },
  {
    id: "hotels",
    label: "Hotels",
    href: "/hotels",
    icon: Hotel,
    megaMenu: {
      columns: [
        {
          heading: "Accommodation",
          links: [
            { label: "Search Hotels", href: "/hotels/search", icon: Hotel, description: "2M+ properties worldwide" },
            { label: "Luxury Resorts", href: "/hotels/resorts", icon: Palmtree, description: "Five-star escapes" },
            { label: "Boutique Hotels", href: "/hotels/boutique", icon: Building2, description: "Unique, intimate stays" },
            { label: "Villas & Apartments", href: "/hotels/villas", icon: Mountain, description: "Home away from home" },
          ],
        },
        {
          heading: "Top Destinations",
          links: [
            { label: "Dubai Hotels", href: "/hotels/dubai", icon: MapPin, badge: "Trending" },
            { label: "Istanbul Hotels", href: "/hotels/istanbul", icon: MapPin },
            { label: "Maldives Resorts", href: "/hotels/maldives", icon: MapPin, badge: "Popular" },
            { label: "Zanzibar Stays", href: "/hotels/zanzibar", icon: MapPin },
          ],
        },
      ],
      featured: {
        title: "Member Exclusive Rates",
        description: "Sign in to unlock up to 25% off on select hotels. Members save more.",
        href: "/hotels/member-deals",
        cta: "Unlock Savings",
        gradient: "from-violet-500 to-fuchsia-600",
        icon: ShieldCheck,
      },
    },
    mobileChildren: [
      { label: "Search Hotels", href: "/hotels/search", icon: Hotel },
      { label: "Luxury Resorts", href: "/hotels/resorts", icon: Palmtree },
      { label: "Boutique Hotels", href: "/hotels/boutique", icon: Building2 },
      { label: "Villas & Apartments", href: "/hotels/villas", icon: Mountain },
    ],
  },
  {
    id: "visa",
    label: "Visa & Docs",
    href: "/visa",
    icon: FileCheck2,
    megaMenu: {
      columns: [
        {
          heading: "Visa Services",
          links: [
            { label: "Tourist Visa", href: "/visa/tourist", icon: Palmtree, description: "Holiday & leisure travel" },
            { label: "Business Visa", href: "/visa/business", icon: Briefcase, description: "Meetings & conferences" },
            { label: "Student Visa", href: "/visa/student", icon: GraduationCap, description: "Study abroad programs" },
            { label: "Work Visa", href: "/visa/work", icon: Building2, description: "Employment abroad" },
          ],
        },
        {
          heading: "Documentation",
          links: [
            { label: "Passport Assistance", href: "/visa/passport", icon: ShieldCheck, description: "New & renewal applications" },
            { label: "Travel Insurance", href: "/visa/insurance", icon: HeartPulse, description: "Coverage for every trip" },
            { label: "Invitation Letters", href: "/visa/invitation", icon: FileCheck2, description: "For visa applications" },
            { label: "Document Checklist", href: "/visa/checklist", icon: FileCheck2, description: "Country-specific guides" },
          ],
        },
      ],
      featured: {
        title: "98% Success Rate",
        description: "Our visa experts have processed 50,000+ applications across 190 countries.",
        href: "/visa",
        cta: "Start Application",
        gradient: "from-emerald-500 to-teal-600",
        icon: ShieldCheck,
      },
    },
    mobileChildren: [
      { label: "Tourist Visa", href: "/visa/tourist", icon: Palmtree },
      { label: "Business Visa", href: "/visa/business", icon: Briefcase },
      { label: "Student Visa", href: "/visa/student", icon: GraduationCap },
      { label: "Passport Assistance", href: "/visa/passport", icon: ShieldCheck },
      { label: "Travel Insurance", href: "/visa/insurance", icon: HeartPulse },
    ],
  },
  {
    id: "packages",
    label: "Packages",
    href: "/packages",
    icon: Package,
    megaMenu: {
      columns: [
        {
          heading: "Holiday Packages",
          links: [
            { label: "Honeymoon Packages", href: "/packages/honeymoon", icon: Sparkles, description: "Romantic getaways" },
            { label: "Family Holidays", href: "/packages/family", icon: Users, description: "Fun for everyone" },
            { label: "Adventure Tours", href: "/packages/adventure", icon: Mountain, description: "Thrill-seeking escapes" },
            { label: "Cruise Packages", href: "/packages/cruise", icon: Ship, description: "Luxury on the water" },
          ],
        },
        {
          heading: "Popular Packages",
          links: [
            { label: "Dubai Explorer", href: "/packages/dubai", icon: MapPin, badge: "Bestseller" },
            { label: "Turkey Delight", href: "/packages/turkey", icon: MapPin, badge: "New" },
            { label: "Thailand Escape", href: "/packages/thailand", icon: MapPin },
            { label: "Maldives Dream", href: "/packages/maldives", icon: MapPin },
          ],
        },
      ],
      featured: {
        title: "Summer Sale 2025",
        description: "Book any package and save up to 30%. Includes flights, hotels and transfers.",
        href: "/packages/summer-sale",
        cta: "Explore Deals",
        gradient: "from-amber-500 to-orange-600",
        icon: Sparkles,
      },
    },
    mobileChildren: [
      { label: "Honeymoon Packages", href: "/packages/honeymoon", icon: Sparkles },
      { label: "Family Holidays", href: "/packages/family", icon: Users },
      { label: "Adventure Tours", href: "/packages/adventure", icon: Mountain },
      { label: "Cruise Packages", href: "/packages/cruise", icon: Ship },
    ],
  },
  {
    id: "advisors",
    label: "Advisors",
    href: "/advisors",
    icon: Headset,
  },
  {
    id: "contact",
    label: "Contact",
    href: "/contact",
    icon: PhoneCall,
  },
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
    id: "start-trip",
    label: "Start My Trip",
    href: "/start-my-trip",
    icon: Globe2,
    intent: "primary",
    ariaLabel: "Start a unified trip",
  },
  {
    id: "consultation",
    label: "Book Consultation",
    href: "/consultation",
    icon: PhoneCall,
    intent: "primary",
    ariaLabel: "Book a travel consultation",
  },
];
