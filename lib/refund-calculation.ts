export type RefundCalculationInput = {
  customerPaidMinor: number;
  supplierReturnedMinor: number;
  supplierPenaltyMinor: number;
  thirdPartyNonRefundableMinor: number;
  jayServiceFeeMinor: number;
  jayFailure?: boolean;
};

function safeMinor(value: number, label: string) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${label} must be a non-negative minor-unit integer.`);
  return value;
}

export function calculateCustomerRefundMinor(input: RefundCalculationInput) {
  const paid = safeMinor(input.customerPaidMinor, "Customer payment");
  const supplierReturned = safeMinor(input.supplierReturnedMinor, "Supplier funds returned");
  const supplierPenalty = safeMinor(input.supplierPenaltyMinor, "Supplier penalty");
  const thirdParty = safeMinor(input.thirdPartyNonRefundableMinor, "Third-party charges");
  const serviceFee = input.jayFailure ? 0 : safeMinor(input.jayServiceFeeMinor, "Jay service fee");
  const deductions = supplierPenalty + thirdParty + serviceFee;
  const refundMinor = Math.min(paid, Math.max(0, supplierReturned - deductions));
  return {
    customerPaidMinor: paid,
    supplierReturnedMinor: supplierReturned,
    supplierPenaltyMinor: supplierPenalty,
    thirdPartyNonRefundableMinor: thirdParty,
    jayNonRefundableServiceFeeMinor: serviceFee,
    refundMinor,
    serviceFeeWaivedForJayFailure: Boolean(input.jayFailure),
  };
}
