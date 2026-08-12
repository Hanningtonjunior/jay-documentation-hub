import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase";

type JsonMap = Record<string, unknown>;

export type EntitlementSnapshot = {
  planId: string;
  planCode: string;
  planName: string;
  subscriptionId: string | null;
  subscriptionStatus: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  features: JsonMap;
  limits: Record<string, number | null>;
};

export class EntitlementError extends Error {
  readonly code: "account_suspended" | "limit_reached" | "feature_unavailable";
  readonly status: number;

  constructor(code: EntitlementError["code"], message: string, status = 403) {
    super(message);
    this.name = "EntitlementError";
    this.code = code;
    this.status = status;
  }
}

function record(value: unknown): JsonMap {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as JsonMap
    : {};
}

function limits(value: unknown) {
  const source = record(value);
  return Object.fromEntries(Object.entries(source).map(([key, raw]) => {
    const number = Number(raw);
    return [key, Number.isFinite(number) && number >= 0 ? number : null];
  }));
}

function rolePlanCode(role: string | null | undefined) {
  if (role === "owner" || role === "admin") return "owner_admin";
  if (role === "staff") return "staff";
  if (role === "agent") return "agent";
  return null;
}

export async function getEntitlementSnapshot(userId: string): Promise<EntitlementSnapshot> {
  const supabase = createSupabaseAdminClient();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, status, suspended_at")
    .eq("id", userId)
    .maybeSingle();
  if (profileError) throw new Error(`Unable to read account entitlements: ${profileError.message}`);
  if (profile?.status === "suspended" || profile?.status === "disabled" || profile?.suspended_at) {
    throw new EntitlementError("account_suspended", "This account is not permitted to perform this action.");
  }

  const internalPlan = rolePlanCode(profile?.role);
  let subscription: Record<string, unknown> | null = null;
  let plan: Record<string, unknown> | null = null;

  if (internalPlan) {
    const result = await supabase.from("plans").select("*").eq("code", internalPlan).eq("status", "active").maybeSingle();
    if (result.error) throw new Error(`Unable to read role entitlements: ${result.error.message}`);
    plan = result.data;
  } else {
    const now = new Date().toISOString();
    const active = await supabase
      .from("subscriptions")
      .select("*, plan:plans(*)")
      .eq("user_id", userId)
      .in("status", ["trialing", "active", "past_due", "grace"])
      .or(`current_period_end.is.null,current_period_end.gte.${now},grace_ends_at.gte.${now}`)
      .order("current_period_end", { ascending: false, nullsFirst: true })
      .limit(1)
      .maybeSingle();
    if (active.error) throw new Error(`Unable to read subscription entitlements: ${active.error.message}`);
    subscription = active.data;
    plan = record(active.data?.plan);

    if (!plan.id) {
      const fallback = await supabase.from("plans").select("*").eq("code", "free").eq("status", "active").single();
      if (fallback.error || !fallback.data) throw new Error("The Free plan is not configured.");
      plan = fallback.data;
      subscription = null;
    }
  }

  if (!plan?.id) throw new Error("The account plan is not configured.");
  return {
    planId: String(plan.id),
    planCode: String(plan.code),
    planName: String(plan.name),
    subscriptionId: subscription?.id ? String(subscription.id) : null,
    subscriptionStatus: subscription?.status ? String(subscription.status) : internalPlan ? "role_assigned" : "free",
    currentPeriodEnd: subscription?.current_period_end ? String(subscription.current_period_end) : null,
    cancelAtPeriodEnd: subscription?.cancel_at_period_end === true,
    features: record(plan.features),
    limits: limits(plan.limits),
  };
}

export function requireFeature(snapshot: EntitlementSnapshot, feature: string) {
  if (!snapshot.features[feature]) {
    throw new EntitlementError("feature_unavailable", `The ${feature.replaceAll("_", " ")} feature is not included in this plan.`);
  }
}

export async function enforceTravellerLimit(userId: string, addingNew: boolean) {
  const snapshot = await getEntitlementSnapshot(userId);
  if (!addingNew) return snapshot;
  const limit = snapshot.limits.saved_travellers;
  if (limit == null) return snapshot;
  const { count, error } = await createSupabaseAdminClient()
    .from("travellers")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) throw new Error(`Unable to verify the saved traveller limit: ${error.message}`);
  if ((count || 0) >= limit) {
    throw new EntitlementError("limit_reached", `Your ${snapshot.planName} plan allows ${limit} saved traveller${limit === 1 ? "" : "s"}.`);
  }
  return snapshot;
}

export async function enforceDocumentStorageLimit(userId: string, incomingBytes: number) {
  const snapshot = await getEntitlementSnapshot(userId);
  const limit = snapshot.limits.document_storage_bytes;
  if (limit == null) return snapshot;
  const { data, error } = await createSupabaseAdminClient()
    .from("documents")
    .select("file_size")
    .eq("user_id", userId)
    .is("deleted_at", null);
  if (error) throw new Error(`Unable to verify document storage usage: ${error.message}`);
  const used = (data || []).reduce((total, item) => total + Number(item.file_size || 0), 0);
  if (used + incomingBytes > limit) {
    throw new EntitlementError("limit_reached", `This upload would exceed the ${snapshot.planName} document-storage limit.`);
  }
  return snapshot;
}
