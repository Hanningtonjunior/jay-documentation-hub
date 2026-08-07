"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type DocumentRow = {
  id: string;
  document_type: string;
  file_name: string;
  file_size: number;
  expiry_date: string | null;
  verification_status: string;
  created_at: string;
};

const documentTypes = ["Passport", "Passport Photo", "Civil ID / Residence Permit", "National ID", "Bank Statement", "Employment Letter", "Salary Certificate", "Travel Insurance Certificate", "Flight Itinerary", "Hotel Reservation", "Invitation Letter", "Sponsor Documents", "Birth Certificate", "Marriage Certificate", "Previous Visa", "Other"];

export function DocumentVaultClient() {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const response = await fetch("/api/portal/documents");
    const json = await response.json();
    if (response.ok) setDocuments(json.data || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const response = await fetch("/api/portal/documents", {
      method: "POST",
      body: new FormData(event.currentTarget)
    });
    const json = await response.json();
    setMessage(response.ok ? "Document uploaded securely." : json.message || "Upload failed.");
    if (response.ok) {
      event.currentTarget.reset();
      await load();
    }
  }

  async function download(id: string) {
    const response = await fetch(`/api/portal/documents/${id}/download`);
    const json = await response.json();
    if (response.ok && json.url) window.open(json.url, "_blank", "noreferrer");
  }

  return (
    <div className="grid gap-5">
      <form onSubmit={upload} className="grid gap-4 rounded-lg border bg-white p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="documentType">Document Type</Label>
            <select id="documentType" name="documentType" className="h-11 w-full rounded-md border px-3 text-sm">
              {documentTypes.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="expiryDate">Expiry date (if applicable)</Label>
            <input id="expiryDate" name="expiryDate" type="date" className="h-11 w-full rounded-md border px-3 text-sm" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="file">Upload PDF or image</Label>
            <input id="file" name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required className="block w-full text-sm" />
          </div>
        </div>
        <Button type="submit">Upload Document</Button>
        {message ? <p className="text-sm font-medium text-primary">{message}</p> : null}
      </form>
      <div className="rounded-lg border bg-white">
        {documents.map((doc) => (
          <div key={doc.id} className="flex flex-col justify-between gap-3 border-b p-4 last:border-b-0 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold text-accent">{doc.document_type}</p>
              <p className="text-sm text-slate-600">{doc.file_name} · {(doc.file_size / 1024).toFixed(1)} KB</p>
              <p className="text-xs text-slate-500">{doc.verification_status.replaceAll("_", " ")}{doc.expiry_date ? ` · Expires ${doc.expiry_date}` : ""}</p>
            </div>
            <Button type="button" variant="outline" onClick={() => download(doc.id)}>Download</Button>
          </div>
        ))}
        {!documents.length ? <p className="p-4 text-sm text-slate-600">No documents uploaded yet.</p> : null}
      </div>
    </div>
  );
}
