"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AdminResource, leadStatuses } from "@/lib/admin-resources";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Row = Record<string, unknown> & { id?: string };

function display(value: unknown) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object" && value !== null) return JSON.stringify(value, null, 2);
  if (value == null) return "";
  return String(value);
}

export function AdminResourceClient({ resourceKey, config }: { resourceKey: string; config: AdminResource }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const pageSize = 10;

  const visibleColumns = useMemo(() => ["created_at", ...config.fields.slice(0, 6).map((field) => field.key)], [config.fields]);
  
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), search: appliedSearch });
      if (status) params.set("status", status);
      const response = await fetch(`/api/admin/${resourceKey}?${params.toString()}`);
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Unable to load records.");
      setRows(json.data || []);
      setCount(json.count || 0);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load records.");
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, page, resourceKey, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const payload: Record<string, unknown> = {};

config.fields.forEach((field) => {
  if (field.type === "boolean") {
    payload[field.key] = formData.get(field.key) === "on";
  } else {
    payload[field.key] = formData.get(field.key);
  }
});

    const url = editing?.id ? `/api/admin/${resourceKey}/${editing.id}` : `/api/admin/${resourceKey}`;
    const method = editing?.id ? "PATCH" : "POST";
    setSaving(true);
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Save failed.");
      setMessage("Saved successfully.");
      formElement.reset();
      setEditing(null);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id?: string) {
    const action = config.archiveInsteadOfDelete ? "Archive" : "Delete";
    if (!id || !confirm(`${action} this record?`)) return;
    try {
      const response = await fetch(`/api/admin/${resourceKey}/${id}`, { method: "DELETE" });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Delete failed.");
      setMessage(`${action}d successfully.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Delete failed.");
    }
  }

  function exportCsv() {
    const params = new URLSearchParams({ export: "csv", search });
    if (status) params.set("status", status);
    window.location.href = `/api/admin/${resourceKey}?${params.toString()}`;
  }

  return (
    <div className="grid gap-8">
      <div className="rounded-lg border bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-[1fr_220px_auto_auto]">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" />
          {config.status ? (
            <select className="rounded-md border px-3 text-sm" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
              <option value="">All statuses</option>
              {(config.statusOptions || leadStatuses).map((item) => <option key={item}>{item}</option>)}
            </select>
          ) : <span />}
          <Button type="button" disabled={loading} onClick={() => {
            const nextSearch = search.trim();
            if (page === 1 && nextSearch === appliedSearch) void load();
            else { setPage(1); setAppliedSearch(nextSearch); }
          }}>{loading ? "Loading..." : "Search"}</Button>
          <Button type="button" variant="outline" onClick={exportCsv}>Export CSV</Button>
        </div>
      </div>

      {!config.readOnly ? <form key={editing?.id || "new"} onSubmit={submit} className="grid gap-4 rounded-lg border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-accent">{editing ? "Edit Record" : "Create Record"}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {config.fields.map((field) => {
            const value = editing ? display(editing[field.key]) : "";
            return (
              <div key={field.key} className={field.type === "textarea" ? "md:col-span-2" : ""}>
                <Label htmlFor={field.key}>{field.label}</Label>
                {field.type === "textarea" || field.type === "json" ? (
                  <Textarea id={field.key} name={field.key} defaultValue={value} required={field.required} className="mt-2" />
                ) : field.type === "status" ? (
                  <select id={field.key} name={field.key} defaultValue={value || config.statusOptions?.[0] || leadStatuses[0]} className="mt-2 h-11 w-full rounded-md border px-3 text-sm">
                    {(config.statusOptions || leadStatuses).map((item) => <option key={item}>{item}</option>)}
                  </select>
                ) : field.type === "boolean" ? (
                  <input id={field.key} name={field.key} type="checkbox" defaultChecked={Boolean(editing?.[field.key] ?? true)} className="mt-4 h-5 w-5" />
                ) : (
                  <Input id={field.key} name={field.key} type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "email" ? "email" : "text"} defaultValue={value} required={field.required} className="mt-2" />
                )}
              </div>
            );
          })}
        </div>
        <div className="flex gap-3">
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Update" : "Create"}</Button>
          {editing ? <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button> : null}
        </div>
        {message ? <p className="text-sm font-medium text-primary">{message}</p> : null}
      </form> : null}

      <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-muted text-xs uppercase text-slate-500">
            <tr>
              {visibleColumns.map((column) => <th key={column} className="px-4 py-3">{column.replaceAll("_", " ")}</th>)}
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t">
                {visibleColumns.map((column) => (
                  <td key={column} className="max-w-64 px-4 py-3">{display(row[column])}</td>
))}
                <td className="space-x-2 px-4 py-3">
                  {config.detailPath && row.id ? <Button asChild size="sm"><Link href={`${config.detailPath}/${row.id}`}>View</Link></Button> : null}
                  {!config.readOnly ? <Button type="button" size="sm" variant="outline" onClick={() => setEditing(row)}>Edit</Button> : null}
                  {!config.readOnly ? <Button type="button" size="sm" variant="ghost" onClick={() => remove(row.id)}>{config.archiveInsteadOfDelete ? "Archive" : "Delete"}</Button> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">{count} records</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
          <Button type="button" variant="outline" disabled={page * pageSize >= count} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </div>
      </div>
    </div>
  );
}
