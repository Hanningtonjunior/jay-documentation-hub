"use client";

import { MessageCircle } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

const actions = [
  ["Quick inquiry", "Hello Jay Documentation Hub, I need travel support."],
  ["Flight inquiry", "Hello, I would like help with a flight quote."],
  ["Visa inquiry", "Hello, I would like visa assistance."],
  ["Consultation inquiry", "Hello, I would like to book a travel consultation."]
];

export function WhatsAppButton() {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "256774893707";

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <details className="group">
        <summary className="flex h-14 w-14 cursor-pointer list-none items-center justify-center rounded-full bg-green-500 text-white shadow-soft transition hover:bg-green-600">
          <MessageCircle className="h-6 w-6" />
        </summary>
        <div className="absolute bottom-16 right-0 w-64 rounded-lg border bg-white p-2 shadow-soft">
          {actions.map(([label, text]) => (
            <a
              key={label}
              href={`https://wa.me/${number}?text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent("whatsapp_click", { type: label })}
              className="block rounded-md px-3 py-2 text-sm font-medium text-accent hover:bg-muted"
            >
              {label}
            </a>
          ))}
        </div>
      </details>
    </div>
  );
}
