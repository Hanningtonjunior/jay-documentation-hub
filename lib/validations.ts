import { z } from "zod";

const required = z.string().trim().min(2, "Required");
const phone = z.string().trim().min(7, "Enter a valid phone number");
const email = z.string().trim().email("Enter a valid email");

export const flightRequestSchema = z.object({
  firstName: required,
  lastName: required,
  email,
  phone,
  departureCity: required,
  destinationCity: required,
  travelDate: z.string().min(1, "Travel date is required"),
  returnDate: z.string().optional(),
  passengers: z.coerce.number().int().min(1).max(20),
  notes: z.string().max(1200).optional()
}).superRefine((data, ctx) => {
  if (data.travelDate < new Date().toISOString().slice(0, 10)) ctx.addIssue({ code: "custom", path: ["travelDate"], message: "Travel date cannot be in the past" });
  if (data.returnDate && data.returnDate < data.travelDate) ctx.addIssue({ code: "custom", path: ["returnDate"], message: "Return must be on or after travel date" });
});

export const visaRequestSchema = z.object({
  nationality: required,
  destinationCountry: required,
  purposeOfTravel: required,
  travelDate: z.string().min(1, "Travel date is required"),
  email,
  phone,
  notes: z.string().max(1200).optional()
}).refine((data) => data.travelDate >= new Date().toISOString().slice(0, 10), { path: ["travelDate"], message: "Travel date cannot be in the past" });

export const contactSchema = z.object({
  name: required,
  email,
  phone: z.string().optional(),
  message: z.string().trim().min(10, "Please include a short message").max(1500)
});

export const consultationSchema = z.object({
  name: required,
  email,
  phone,
  topic: required,
  preferredDate: z.string().min(1, "Preferred date is required"),
  notes: z.string().max(1200).optional()
}).refine((data) => data.preferredDate >= new Date().toISOString().slice(0, 10), { path: ["preferredDate"], message: "Preferred date cannot be in the past" });

export const hotelRequestSchema = z.object({
  name: required,
  email,
  phone: z.string().optional(),
  destination: required,
  checkIn: z.string().min(1, "Check-in date is required"),
  checkOut: z.string().min(1, "Check-out date is required"),
  guests: z.coerce.number().int().min(1).max(20),
  budget: z.string().optional(),
  notes: z.string().max(1200).optional()
}).superRefine((data, ctx) => {
  if (data.checkIn < new Date().toISOString().slice(0, 10)) ctx.addIssue({ code: "custom", path: ["checkIn"], message: "Check-in cannot be in the past" });
  if (data.checkOut <= data.checkIn) ctx.addIssue({ code: "custom", path: ["checkOut"], message: "Check-out must be after check-in" });
});

export const advisorLeadSchema = z.object({
  name: required,
  email,
  phone: z.string().optional(),
  tripType: required,
  destination: z.string().optional(),
  travelDates: z.string().optional(),
  budget: z.string().optional(),
  notes: z.string().max(1200).optional()
});

export const flightSearchSchema = z
  .object({
    revalidate: z.boolean().optional(),
    offerId: z.string().optional(),

    tripType: z
      .enum(["one_way", "round_trip"])
      .optional(),

    origin: z.string().regex(/^[A-Z]{3}$/).optional(),
    destination: z.string().regex(/^[A-Z]{3}$/).optional(),

    departureDate: z.string().optional(),
    returnDate: z.string().optional(),

    adults: z.coerce.number().int().min(1).max(9).optional(),
    children: z.coerce.number().int().min(0).max(9).optional(),

    cabinClass: z
      .enum([
        "economy",
        "premium_economy",
        "business",
        "first",
      ])
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.revalidate) {
      if (!data.offerId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "offerId is required.",
          path: ["offerId"],
        });
      }
      return;
    }

    if (!data.tripType) ctx.addIssue({ code: "custom", path: ["tripType"], message: "Required" });
    if (!data.origin) ctx.addIssue({ code: "custom", path: ["origin"], message: "Required" });
    if (!data.destination) ctx.addIssue({ code: "custom", path: ["destination"], message: "Required" });
    if (!data.departureDate) ctx.addIssue({ code: "custom", path: ["departureDate"], message: "Required" });
    if (data.adults === undefined) ctx.addIssue({ code: "custom", path: ["adults"], message: "Required" });
    if (data.children === undefined) ctx.addIssue({ code: "custom", path: ["children"], message: "Required" });
    if (!data.cabinClass) ctx.addIssue({ code: "custom", path: ["cabinClass"], message: "Required" });
    if (data.origin && data.destination && data.origin === data.destination) ctx.addIssue({ code: "custom", path: ["destination"], message: "Destination must differ from origin" });
    if (data.departureDate && !/^\d{4}-\d{2}-\d{2}$/.test(data.departureDate)) ctx.addIssue({ code: "custom", path: ["departureDate"], message: "Invalid date" });
    if (data.departureDate && data.departureDate < new Date().toISOString().slice(0, 10)) ctx.addIssue({ code: "custom", path: ["departureDate"], message: "Departure cannot be in the past" });
    if (data.tripType === "round_trip" && !data.returnDate) ctx.addIssue({ code: "custom", path: ["returnDate"], message: "Return date is required" });
    if (data.returnDate && data.departureDate && data.returnDate < data.departureDate) ctx.addIssue({ code: "custom", path: ["returnDate"], message: "Return must be on or after departure" });
    if ((data.adults || 0) + (data.children || 0) > 9) ctx.addIssue({ code: "custom", path: ["children"], message: "A maximum of 9 travellers is supported" });
  });
export type FlightRequestInput = z.infer<typeof flightRequestSchema>;
export type VisaRequestInput = z.infer<typeof visaRequestSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
export type ConsultationInput = z.infer<typeof consultationSchema>;
export type HotelRequestInput = z.infer<typeof hotelRequestSchema>;
export type AdvisorLeadInput = z.infer<typeof advisorLeadSchema>;
export type FlightSearchInput = z.infer<typeof flightSearchSchema>;
