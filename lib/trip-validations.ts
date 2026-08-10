import { z } from "zod";

const shortText = z.string().trim().max(160);
const optionalText = shortText.optional().default("");
const optionalDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional().default("");
const optionalUuid = z.union([z.literal(""), z.string().uuid()]).optional().default("");

export const travellerInputSchema = z.object({
  id: optionalUuid,
  relationship: z.enum(["PRIMARY", "SPOUSE", "CHILD", "DEPENDANT", "OTHER"]).optional().default("PRIMARY"),
  legalFirstName: z.string().trim().min(1).max(100),
  middleName: optionalText,
  lastName: z.string().trim().min(1).max(100),
  dateOfBirth: optionalDate,
  nationality: optionalText,
  passportNumber: optionalText,
  passportIssuingCountry: optionalText,
  passportExpiryDate: optionalDate,
  residenceCountry: optionalText,
  phone: optionalText,
  address: z.string().trim().max(500).optional().default(""),
  employmentStatus: optionalText,
  employer: optionalText,
  occupation: optionalText,
}).superRefine((data, ctx) => {
  const today = new Date().toISOString().slice(0, 10);
  if (data.dateOfBirth && data.dateOfBirth >= today) ctx.addIssue({ code: "custom", path: ["dateOfBirth"], message: "Date of birth must be in the past" });
  if (data.passportExpiryDate && data.passportExpiryDate <= today) ctx.addIssue({ code: "custom", path: ["passportExpiryDate"], message: "Passport must not be expired" });
});

export const tripInputSchema = z.object({
  id: optionalUuid,
  primaryTravellerId: optionalUuid,
  originCountry: optionalText,
  destinationCountry: optionalText,
  departureDate: optionalDate,
  returnDate: optionalDate,
  purpose: z.enum(["TOURISM", "BUSINESS", "VISIT"]).optional().default("TOURISM"),
}).refine((data) => !data.returnDate || !data.departureDate || data.returnDate >= data.departureDate, { path: ["returnDate"], message: "Return must be on or after departure" });

export const visaCheckSchema = z.object({
  passportCountry: z.string().trim().min(2).max(160),
  residenceCountry: optionalText,
  destinationCountry: z.string().trim().min(2).max(160),
  travelPurpose: z.enum(["TOURISM", "BUSINESS", "VISIT"]).optional().default("TOURISM"),
});

export const visaApplicationSchema = z.object({
  travellerId: z.string().uuid(),
  tripId: optionalUuid,
  ruleId: optionalUuid,
  destinationCountry: z.string().trim().min(2).max(160),
  visaType: optionalText,
  purpose: z.enum(["TOURISM", "BUSINESS", "VISIT"]).optional().default("TOURISM"),
  departureDate: optionalDate,
  returnDate: optionalDate,
  documents: z.array(z.object({
    document_type: z.string().trim().min(1).max(160),
    required: z.boolean().optional(),
    instructions: z.string().trim().max(1000).optional(),
  })).max(50).optional().default([]),
}).refine((data) => !data.returnDate || !data.departureDate || data.returnDate >= data.departureDate, { path: ["returnDate"], message: "Return must be on or after departure" });

export const insuranceRequestSchema = z.object({
  tripId: optionalUuid,
  travellerId: optionalUuid,
  destinationCountry: z.string().trim().min(2).max(160),
  residenceCountry: optionalText,
  departureDate: optionalDate,
  returnDate: optionalDate,
  requestedCoverage: z.string().trim().max(1000).optional().default(""),
}).refine((data) => !data.returnDate || !data.departureDate || data.returnDate >= data.departureDate, { path: ["returnDate"], message: "Return must be on or after departure" });
