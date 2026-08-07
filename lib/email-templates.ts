import { company } from "@/lib/constants";
import { siteUrl } from "@/lib/utils";

function brandedLayout(title: string, body: string) {
  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#f4f7fb;padding:32px;color:#0B1F44">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e6edf7;border-radius:8px;overflow:hidden">
        <div style="background:#0A4BFF;color:#ffffff;padding:24px">
          <h1 style="margin:0;font-size:22px">${company.name}</h1>
          <p style="margin:6px 0 0;font-size:14px">${company.tagline}</p>
        </div>
        <div style="padding:28px">
          <h2 style="margin:0 0 16px;font-size:20px;color:#0B1F44">${title}</h2>
          <div style="font-size:15px;line-height:1.7;color:#334155">${body}</div>
          <p style="margin-top:28px;font-size:13px;color:#64748b">Need help? Reply to this email or contact ${company.email}.</p>
        </div>
      </div>
    </div>
  `;
}

export function flightRequestEmail(summary: string) {
  return brandedLayout(
    "Flight request received",
    `<p>Thank you for requesting a flight quote. Our team will review your route, dates and passenger details.</p><p><strong>Summary:</strong> ${summary}</p>`
  );
}

export function visaRequestEmail(summary: string) {
  return brandedLayout(
    "Visa assistance request received",
    `<p>We received your visa assistance request. Our team will review your destination, travel purpose and documentation needs.</p><p><strong>Summary:</strong> ${summary}</p>`
  );
}

export function consultationEmail(summary: string) {
  return brandedLayout(
    "Consultation request received",
    `<p>Your consultation request has been received. If payment is required, complete Stripe Checkout to confirm your session.</p><p><strong>Summary:</strong> ${summary}</p>`
  );
}

export function invoiceEmail(description: string, amount: number, currency: string, checkoutUrl?: string | null) {
  return brandedLayout(
    "Invoice created",
    `<p>An invoice has been created for your travel service.</p><p><strong>${description}</strong></p><p><strong>Amount:</strong> ${currency.toUpperCase()} ${amount.toFixed(2)}</p>${
      checkoutUrl ? `<p><a href="${checkoutUrl}" style="display:inline-block;background:#0A4BFF;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none">Pay invoice</a></p>` : ""
    }`
  );
}

export function statusUpdateEmail(status: string, context: string) {
  return brandedLayout(
    "Request status updated",
    `<p>Your ${context} has been updated to <strong>${status}</strong>.</p><p>You can track requests from your client portal when your account is connected.</p><p><a href="${siteUrl("/portal")}" style="color:#0A4BFF">Open client portal</a></p>`
  );
}

export function adminNotificationEmail(kind: string, summary: string) {
  return brandedLayout(
    `New ${kind}`,
    `<p>A new ${kind.toLowerCase()} has been submitted.</p><p><strong>Summary:</strong> ${summary}</p>`
  );
}

export function documentUploadEmail(documentType: string) {
  return brandedLayout(
    "Document uploaded",
    `<p>We received your <strong>${documentType}</strong> in the secure document vault.</p><p>Documents are stored privately and accessed through signed URLs.</p>`
  );
}
