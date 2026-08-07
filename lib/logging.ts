import { createSupabaseAdminClient } from "@/lib/supabase";

export async function auditLog(input: {
  actorId?: string | null;
  action: string;
  entityTable: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.info("[audit]", input.action, input.entityTable, input.entityId);
    return;
  }

  const supabase = createSupabaseAdminClient();
  await supabase.from("audit_logs").insert({
    actor_id: input.actorId || null,
    action: input.action,
    entity_table: input.entityTable,
    entity_id: input.entityId || null,
    metadata: input.metadata || {},
    ip_address: input.ipAddress || null
  });
}
