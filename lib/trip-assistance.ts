export const VISA_DISCLAIMER = "Jay Documentation Hub provides visa documentation and application assistance. We are not an embassy, consulate, immigration authority or government agency. Visa decisions are made solely by the relevant authorities and approval cannot be guaranteed.";
export const INSURANCE_DISCLAIMER = "Insurance products are provided or underwritten by the identified insurance provider. Jay Documentation Hub does not itself underwrite insurance unless explicitly authorized and licensed to do so.";

export type VisaRequirementResult = {
  status: "VISA_FREE" | "VISA_ON_ARRIVAL" | "EVISA" | "VISA_REQUIRED" | "MANUAL_REVIEW" | "UNKNOWN";
  rule: Record<string, unknown> | null;
  documents: Record<string, unknown>[];
  verified: boolean;
  message: string;
};

export function unknownVisaResult(): VisaRequirementResult {
  return { status: "UNKNOWN", rule: null, documents: [], verified: false, message: "Requirements need verification by a Jay travel specialist." };
}

export class ManualVisaProvider {
  readonly mode = "MANUAL";
  async submitApplication() { return { status: "PENDING_MANUAL_PROCESSING" }; }
}

export class ManualInsuranceProvider {
  readonly mode = "MANUAL";
  async getQuote() { return { status: "QUOTE_REQUESTED" }; }
}
