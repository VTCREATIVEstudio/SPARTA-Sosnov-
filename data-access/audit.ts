import "server-only";

import { z } from "zod";

import { uuidSchema } from "@/lib/application/contracts";
import {
  createDataMutationError,
  createUnauthorizedError,
  parseApplicationInput,
  parseDatabaseResponse,
} from "@/lib/application/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const sensitiveMetadataKeyPattern = /(^|_)(authorization|cookie|key|password|secret|token)($|_)/;
const auditMetadataValueSchema = z.union([
  z.string().max(200),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

export const auditMetadataSchema = z
  .record(
    z
      .string()
      .min(1)
      .max(60)
      .regex(/^[a-z][a-zA-Z0-9]*$/),
    auditMetadataValueSchema,
  )
  .superRefine((metadata, context) => {
    const keys = Object.keys(metadata);

    if (keys.length > 20) {
      context.addIssue({ code: "custom", message: "Auditní metadata obsahují příliš mnoho polí." });
    }

    for (const key of keys) {
      const normalizedKey = key.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();

      if (sensitiveMetadataKeyPattern.test(normalizedKey)) {
        context.addIssue({
          code: "custom",
          message: "Auditní metadata obsahují zakázané citlivé pole.",
          path: [key],
        });
      }
    }
  });

export const auditEntryInputSchema = z
  .object({
    action: z.enum([
      "create",
      "update",
      "archive",
      "publish",
      "unpublish",
      "assign-role",
      "revoke-role",
      "delete",
    ]),
    metadata: auditMetadataSchema.default({}),
    resourceId: uuidSchema.nullable().default(null),
    resourceType: z
      .string()
      .min(2)
      .max(80)
      .regex(/^[a-z][a-z0-9-]*$/),
  })
  .strict();

const auditResultSchema = z
  .object({ created_at: z.iso.datetime({ offset: true }), id: z.number().int().positive() })
  .strict();

export async function writeAuditEntry(input: unknown) {
  const entry = parseApplicationInput(auditEntryInputSchema, input);
  const userClient = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } = await userClient.auth.getClaims();
  const actorResult = uuidSchema.safeParse(claimsData?.claims?.sub);

  if (claimsError || !actorResult.success) {
    throw createUnauthorizedError();
  }

  const adminClient = createSupabaseAdminClient();
  const { data, error } = await adminClient
    .from("audit_log")
    .insert({
      action: entry.action,
      actor_profile_id: actorResult.data,
      metadata: entry.metadata,
      resource_id: entry.resourceId,
      resource_type: entry.resourceType,
    })
    .select("id, created_at")
    .single();

  if (error) {
    throw createDataMutationError("audit.insert", error);
  }

  const result = parseDatabaseResponse(auditResultSchema, data, "audit.insert");

  return {
    createdAt: result.created_at,
    id: result.id,
  } as const;
}
