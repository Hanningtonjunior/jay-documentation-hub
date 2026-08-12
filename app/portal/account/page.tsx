import { redirect } from "next/navigation";
import { AccountSettingsForm } from "@/components/portal/AccountSettingsForm";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser(); if (!user) redirect("/portal/login?next=/portal/account"); const supabase = createSupabaseAdminClient();
  const [{ data: profile }, { data: preferences }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("communication_preferences").select("service_updates, marketing_email").eq("user_id", user.id).maybeSingle(),
  ]);
  return <section className="bg-muted px-4 py-12"><div className="mx-auto max-w-3xl"><Badge>Account</Badge><h1 className="mt-4 text-3xl font-bold">Profile, privacy & preferences</h1><p className="mt-2 text-slate-600">Signed in as {user.email}</p><div className="mt-8"><AccountSettingsForm fullName={profile?.full_name || ""} serviceUpdates={preferences?.service_updates ?? true} marketingEmail={preferences?.marketing_email ?? false} /></div></div></section>;
}
