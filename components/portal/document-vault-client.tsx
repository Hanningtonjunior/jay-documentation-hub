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
  malware_scan_status: string;
  retention_until: string | null;
  created_at: string;
};

const documentTypes = ["Passport", "Passport Photo", "Civil ID / Residence Permit", "National ID", "Bank Statement", "Employment Letter", "Salary Certificate", "Travel Insurance Certificate", "Flight Itinerary", "Hotel Reservation", "Invitation Letter", "Sponsor Documents", "Birth Certificate", "Marriage Certificate", "Previous Visa", "Other"];

export function DocumentVaultClient() {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/portal/documents");
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Unable to load documents.");
      setDocuments(json.data || []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load documents.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const formElement = event.currentTarget;
    setUploading(true);
    try {
      const response = await fetch("/api/portal/documents", {
        method: "POST",
        body: new FormData(formElement)
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Upload failed.");
      setMessage("Document uploaded to quarantine. It becomes downloadable after malware review marks it clean.");
      formElement.reset();
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function download(id: string) {
    setMessage(null);
    setDownloadingId(id);
    try {
      const response = await fetch(`/api/portal/documents/${id}/download`);
      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.url) throw new Error(json.message || "Download failed.");
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Download failed.");
    } finally {
      setDownloadingId(null);
    }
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
        <Button type="submit" disabled={uploading}>{uploading ? "Uploading..." : "Upload Document"}</Button>
        {message ? <p role="status" aria-live="polite" className="text-sm font-medium text-primary">{message}</p> : null}
      </form>
      <div className="rounded-lg border bg-white">
        {documents.map((doc) => (
          <div key={doc.id} className="flex flex-col justify-between gap-3 border-b p-4 last:border-b-0 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold text-accent">{doc.document_type}</p>
              <p className="text-sm text-slate-600">{doc.file_name} · {(doc.file_size / 1024).toFixed(1)} KB</p>
              <p className="text-xs text-slate-500">Document: {doc.verification_status.replaceAll("_", " ")} · Security: {doc.malware_scan_status.replaceAll("_", " ")}{doc.expiry_date ? ` · Expires ${doc.expiry_date}` : ""}{doc.retention_until ? ` · Review retention by ${doc.retention_until}` : ""}</p>
            </div>
            <Button type="button" variant="outline" disabled={downloadingId === doc.id || doc.malware_scan_status !== "clean"} onClick={() => download(doc.id)}>{doc.malware_scan_status !== "clean" ? "Quarantined" : downloadingId === doc.id ? "Preparing..." : "Download"}</Button>
          </div>
        ))}
        {loading ? <p className="p-4 text-sm text-slate-600">Loading documents...</p> : null}
        {!loading && !documents.length ? <p className="p-4 text-sm text-slate-600">No documents uploaded yet.</p> : null}
      </div>
    </div>
  );
}
