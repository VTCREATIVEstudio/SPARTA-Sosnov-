import "server-only";

import { z } from "zod";

import {
  createPaginatedResult,
  getPaginationRange,
  paginationInputSchema,
} from "@/lib/application/contracts";
import {
  createDataAccessError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const actionSchema = z.enum([
  "create",
  "update",
  "archive",
  "publish",
  "unpublish",
  "assign-role",
  "revoke-role",
  "delete",
]);

export const auditMetadataSchema = z
  .object({
    operation: z.enum(["INSERT", "UPDATE", "DELETE"]),
    changed_columns: z.array(z.string().min(1).max(80)).max(80),
    related_ids: z.record(z.string().min(1).max(40), z.uuid()).optional(),
  })
  .strict();

const auditFilterSchema = paginationInputSchema
  .extend({
    action: actionSchema.optional(),
    actorProfileId: z.uuid().optional(),
    resourceType: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z][a-z0-9_]*$/u)
      .optional(),
  })
  .strict();

const auditRowSchema = z
  .object({
    action: actionSchema,
    actor_profile_id: z.uuid().nullable(),
    created_at: z.iso.datetime({ offset: true }),
    id: z.number().int().positive(),
    metadata: z.record(z.string(), z.unknown()),
    resource_id: z.uuid().nullable(),
    resource_type: z.string().min(2).max(80),
  })
  .strict();

export type AdminAuditEntry = Readonly<{
  action: z.infer<typeof actionSchema>;
  actorProfileId: string | null;
  changedColumns: readonly string[];
  createdAt: string;
  id: number;
  resourceId: string | null;
  resourceType: string;
}>;

export async function getAdminAuditEntries(input: unknown = {}) {
  await requireAdminCapability("audit.read");
  const filters = parseApplicationInput(auditFilterSchema, input);
  const range = getPaginationRange(filters);
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("audit_log")
    .select("id, actor_profile_id, resource_type, resource_id, action, metadata, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(range.from, range.to);

  if (filters.action) query = query.eq("action", filters.action);
  if (filters.actorProfileId) query = query.eq("actor_profile_id", filters.actorProfileId);
  if (filters.resourceType) query = query.eq("resource_type", filters.resourceType);

  const { data, error, count } = await query;
  if (error) throw createDataAccessError("admin.audit.list", error);

  const rows = parseDatabaseResponse(auditRowSchema.array(), data, "admin.audit.list");
  const total = parseDatabaseResponse(z.number().int().nonnegative(), count, "admin.audit.count");
  return createPaginatedResult(
    rows.map((row): AdminAuditEntry => ({
      action: row.action,
      actorProfileId: row.actor_profile_id,
      changedColumns: safeChangedColumns(row.metadata.changed_columns),
      createdAt: row.created_at,
      id: row.id,
      resourceId: row.resource_id,
      resourceType: row.resource_type,
    })),
    total,
    filters,
  );
}

function safeChangedColumns(value: unknown): readonly string[] {
  const result = z.array(z.string().min(1).max(80)).max(80).safeParse(value);
  return result.success ? result.data : [];
}
