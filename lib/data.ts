import {
  BriefcaseBusiness,
  Building2,
  FileCheck2,
  Hotel,
  Plane,
  ShieldCheck,
  Stamp,
  Users
} from "lucide-react";

export const services = [
  {
    title: "Flight Booking",
    slug: "flight-booking",
    description: "Request flight options for Uganda, Kuwait, UAE, East Africa and GCC routes with practical itinerary support.",
    pricing: "Quote based",
    icon: Plane
  },
  {
    title: "Visa Assistance",
    slug: "visa-assistance",
    description: "Guidance on visa requirements, document preparation, appointment readiness and application follow-up.",
    pricing: "From $35",
    icon: Stamp
  },
  {
    title: "Travel Insurance",
    slug: "travel-insurance",
    description: "Insurance coordination for leisure, work, family visits and immigration-related travel.",
    pricing: "Quote based",
    icon: ShieldCheck
  },
  {
    title: "Hotel Reservations",
    slug: "hotel-reservations",
    description: "Short stay and extended stay booking support near airports, embassies, business districts and city centers.",
    pricing: "Quote based",
    icon: Hotel
  },
  {
    title: "Airport Transfers",
    slug: "airport-transfers",
    description: "Pickup and drop-off coordination so arrivals and departures feel calm, clear and on schedule.",
    pricing: "Quote based",
    icon: Building2
  },
  {
    title: "Document Processing",
    slug: "document-processing",
    description: "Support for document checklists, form preparation, travel files, residency paperwork and record organization.",
    pricing: "From $25",
    icon: FileCheck2
  },
  {
    title: "Residency Guidance",
    slug: "residency-guidance",
    description: "Practical guidance for expatriates navigating immigration, renewals and residency documentation.",
    pricing: "Consultation",
    icon: BriefcaseBusiness
  },
  {
    title: "Travel Consultations",
    slug: "travel-consultations",
    description: "Paid one-on-one planning sessions for routes, documents, visa timelines and travel readiness.",
    pricing: "Configurable",
    icon: Users
  }
];

export const testimonials = [
  {
    name: "Miriam A.",
    location: "Kampala to Kuwait",
    quote: "Jay Documentation Hub helped me understand every document I needed before booking my travel. The process felt organized from day one."
  },
  {
    name: "Abdullah K.",
    location: "Kuwait",
    quote: "Clear communication, fast follow-up and excellent travel support for my family visit documentation."
  },
  {
    name: "Sarah N.",
    location: "Dubai",
    quote: "The consultation saved me time and helped me avoid mistakes with my visa preparation."
  }
];

export const faqs = [
  {
    question: "Do you only serve travelers from Uganda?",
    answer: "No. We support clients across Uganda, Kuwait, UAE, East Africa and GCC countries depending on the service required."
  },
  {
    question: "Can you guarantee visa approval?",
    answer: "No agency can ethically guarantee approval. We help you prepare accurate documentation and understand the process."
  },
  {
    question: "How fast do you respond to requests?",
    answer: "Most new requests are reviewed within one business day, with urgent travel cases prioritized where possible."
  },
  {
    question: "Can I pay for a consultation online?",
    answer: "Yes. The consultation page integrates Stripe Checkout for secure payment."
  }
];

export const blogPosts = [
  {
    slug: "uganda-to-kuwait-travel-documents",
    title: "Documents to Prepare Before Traveling from Uganda to Kuwait",
    excerpt: "A practical checklist for travelers preparing passports, visa files, tickets and supporting documents.",
    category: "Visa guides",
    date: "2026-06-01"
  },
  {
    slug: "uae-transit-planning",
    title: "How to Plan a Smooth UAE Transit",
    excerpt: "What to review before booking a connecting itinerary through major UAE airports.",
    category: "Travel guides",
    date: "2026-05-18"
  },
  {
    slug: "kuwait-expat-document-updates",
    title: "Kuwait Expat Document Readiness Checklist",
    excerpt: "A simple way to keep residency, passport, insurance and travel records easy to access.",
    category: "Kuwait updates",
    date: "2026-05-02"
  }
];
