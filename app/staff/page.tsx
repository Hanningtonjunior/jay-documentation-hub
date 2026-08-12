import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOperator } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function StaffDashboardPage() {
  const user = await requireOperator();
  const supabase = createSupabaseAdminClient();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  let query = supabase.from("service_requests").select("id, reference, service_slug, customer_name, status, priority, due_at, updated_at").order("updated_at", { ascending: false }).limit(50);
  if (profile?.role === "staff") query = query.eq("assigned_to", user.id);
  if (profile?.role === "agent") query = query.eq("agent_id", user.id);
  const { data: requests } = await query;
  return <section className="bg-muted px-4 py-12"><div className="mx-auto max-w-6xl"><Badge>{profile?.role || "Operator"} queue</Badge><h1 className="mt-4 text-3xl font-bold">Assigned work</h1><p className="mt-2 text-slate-600">This queue is server-scoped to your role and assignments. Admins and owners can review the full queue.</p>
    <div className="mt-8 grid gap-4">{requests?.length ? requests.map((request) => <Card key={request.id}><CardHeader><CardTitle>{request.reference} · {request.service_slug.replaceAll("-", " ")}</CardTitle></CardHeader><CardContent><p>{request.customer_name} · {request.status.replaceAll("_", " ")} · {request.priority}</p>{["admin", "owner"].includes(profile?.role || "") ? <Button asChild size="sm" className="mt-4"><Link href="/admin/service-requests">Open admin queue</Link></Button> : <p className="mt-3 text-sm text-slate-600">Contact an administrator for changes requiring supplier, payment or reassignment access.</p>}</CardContent></Card>) : <p className="rounded-lg border bg-white p-6">No records are assigned to this queue.</p>}</div>
  </div></section>;
}
