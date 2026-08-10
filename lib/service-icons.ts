import {
  BriefcaseBusiness,
  Building2,
  FileCheck2,
  Hotel,
  Plane,
  ShieldCheck,
  Stamp,
  Users,
} from "lucide-react";

export const serviceIcons = {
  "flight-booking": Plane,
  "visa-assistance": Stamp,
  "travel-insurance": ShieldCheck,
  "hotel-reservations": Hotel,
  "airport-transfers": Building2,
  "document-processing": FileCheck2,
  "residency-guidance": BriefcaseBusiness,
  "travel-consultations": Users,
} as const;
