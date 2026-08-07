import "server-only";

import {
  jayMailIdempotency,
  sendJayMailEvent,
} from "@/lib/jay-mail-events";

export async function sendLeadEmails(
  customerEmail: string,
  summary: string,
  contactId: string,
  customerName?: string,
) {
  return sendJayMailEvent({
    event: "contact.requested",
    to: customerEmail,
    variables: {
      customerName,
      requestId: contactId,
      summary,
    },
    idempotencyKey: jayMailIdempotency.contactRequested(contactId),
  });
}

export async function sendStatusUpdateEmail(
  customerEmail: string,
  status: string,
  context: string,
  resource: string,
  recordId: string,
) {
  return sendJayMailEvent({
    event: "status.updated",
    to: customerEmail,
    variables: {
      referenceId: recordId,
      status,
      context,
    },
    idempotencyKey: jayMailIdempotency.statusUpdated(resource, recordId, status),
  });
}

export async function sendDocumentUploadEmail(
  customerEmail: string,
  documentType: string,
  documentId: string,
) {
  return sendJayMailEvent({
    event: "document.uploaded",
    to: customerEmail,
    variables: { documentType, documentId },
    idempotencyKey: jayMailIdempotency.documentUploaded(documentId),
  });
}

export async function sendInvoiceEmail(
  customerEmail: string,
  description: string,
  amount: number,
  currency: string,
  invoiceId: string,
  checkoutUrl?: string | null,
) {
  return sendJayMailEvent({
    event: "invoice.created",
    to: customerEmail,
    variables: {
      invoiceId,
      description,
      amount,
      currency,
      checkoutUrl,
    },
    idempotencyKey: jayMailIdempotency.invoiceCreated(invoiceId),
  });
}
