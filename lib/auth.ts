import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createSupabaseAdminClient } from "@/lib/supabase";

export async function createSupabaseUserClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Parameters<typeof cookieStore.set>[2];
          }[]
        ) {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        }
      }
    }
  );
}

export async function getCurrentUser() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function requireActiveUser() {
  const user = await requireUser();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Account authorization is not configured.");
  const { data, error } = await createSupabaseAdminClient()
    .from("profiles")
    .select("status, suspended_at")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error("Unable to verify account status.");
  if (data?.status === "suspended" || data?.status === "disabled" || data?.suspended_at) {
    throw new Error("Account suspended");
  }
  return user;
}

export async function requireRole(roles: Array<"staff" | "agent" | "admin" | "owner">) {
  const user = await requireUser();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Admin authorization is not configured.");
  }

  const supabase = createSupabaseAdminClient();
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!data?.role || !roles.includes(data.role)) {
    throw new Error("Forbidden");
  }
  return user;
}

export async function requireAdmin() {
  return requireRole(["admin", "owner"]);
}

export async function requireOperator() {
  return requireRole(["staff", "agent", "admin", "owner"]);
}
