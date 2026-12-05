import { z } from "zod";

import { uuidSchema } from "@/lib/application/contracts";
import { getSiteUrl } from "@/lib/env";

const publicMediaObjectPathSchema = z
  .string()
  .min(1)
  .refine((value) => !value.startsWith("/") && !/(^|\/)\.\.(\/|$)/.test(value), {
    message: "Neplatná cesta veřejného média.",
  });

export const publicMediaRecordSchema = z
  .object({
    alt_text: z.string().nullable(),
    height: z.number().int().positive().nullable(),
    id: uuidSchema,
    mime_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"]),
    object_path: publicMediaObjectPathSchema,
    width: z.number().int().positive().nullable(),
  })
  .strict();

export type PublicMediaDto = Readonly<{
  altText: string | null;
  height: number | null;
  id: string;
  mimeType: z.infer<typeof publicMediaRecordSchema>["mime_type"];
  objectPath: string;
  width: number | null;
}>;

export function toPublicMediaDto(record: z.infer<typeof publicMediaRecordSchema>): PublicMediaDto {
  return {
    altText: record.alt_text,
    height: record.height,
    id: record.id,
    mimeType: record.mime_type,
    objectPath: record.object_path,
    width: record.width,
  };
}

export function getPublicMediaUrl(mediaId: PublicMediaDto["id"]) {
  return `/api/media/public/${uuidSchema.parse(mediaId)}`;
}

export function getAbsolutePublicMediaUrl(mediaId: PublicMediaDto["id"]) {
  return new URL(getPublicMediaUrl(mediaId), getSiteUrl()).toString();
}
