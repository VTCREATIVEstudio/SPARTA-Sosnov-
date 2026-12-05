import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";
import sharp, { type Metadata } from "sharp";
import { z } from "zod";

import { getAdminCapabilityAccess } from "@/features/admin/admin-access";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 16 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_IMAGE_EDGE = 20_000;
const HERO_RATIO_TOLERANCE = 0.05;

const usageTargetSchema = z.enum([
  "homepage_hero_desktop",
  "homepage_hero_mobile",
  "player_photo",
  "partner_logo",
]);

const uploadFieldsSchema = z.object({
  target: usageTargetSchema,
  altText: z.string().trim().min(1).max(300),
  sourceNote: z.string().trim().max(500),
  rightsHolder: z.string().trim().max(180),
  rightsConfirmed: z.boolean(),
});

const mimeExtensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

type UploadMime = keyof typeof mimeExtensions;
type WorkflowState = "started" | "completed" | "compensated" | "failed";
type StorageObject = Readonly<{
  bucket: "club-originals" | "club-public";
  path: string;
  role: string;
}>;

export async function POST(request: Request) {
  const access = await getAdminCapabilityAccess("media.manage");
  if (access.status !== "allowed") return accessFailure(access.status);
  if (!isSameOrigin(request))
    return problem(403, "origin", "Požadavek musí pocházet z této stránky.");

  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data\s*;\s*boundary=/iu.test(contentType)) {
    return problem(415, "multipart", "Očekává se formulář s vybraným souborem.");
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const parsedLength = Number(contentLength);
    if (
      !Number.isSafeInteger(parsedLength) ||
      parsedLength < 0 ||
      parsedLength > MAX_REQUEST_BYTES
    ) {
      return problem(413, "size", "Požadavek překračuje limit 25 MB.");
    }
  }

  const rawBody = await readBoundedBody(request, MAX_REQUEST_BYTES);
  if (!rawBody) return problem(413, "size", "Požadavek překračuje limit 25 MB.");

  let formData: FormData;
  try {
    formData = await new Request(request.url, {
      method: "POST",
      headers: { "content-type": contentType },
      body: new Blob([rawBody]),
    }).formData();
  } catch {
    return problem(400, "multipart", "Formulář se nepodařilo načíst.");
  }

  const formResult = readUploadForm(formData);
  if (!formResult.success)
    return problem(400, "fields", "Zkontrolujte cíl, alt text a práva k použití.");
  const { fields, file } = formResult.data;
  if (file.size < 1 || file.size > MAX_FILE_BYTES) {
    return problem(413, "file-size", "Soubor musí mít velikost nejvýše 25 MB.");
  }

  const decoded = await decodeAndConvert(file, fields.target);
  if (!decoded.success) {
    return problem(decoded.status, decoded.code, decoded.message);
  }
  if (fields.rightsConfirmed && (!fields.rightsHolder || !fields.sourceNote)) {
    return problem(400, "rights", "Pro potvrzení práv vyplňte držitele práv a zdroj.");
  }

  const mediaId = randomUUID();
  const workflowId = randomUUID();
  const originalPath = `originals/${mediaId}/source.${mimeExtensions[decoded.mime]}`;
  const publicVariantPath = `assets/${mediaId}/public.webp`;
  const originalObject: StorageObject = {
    bucket: "club-originals",
    path: originalPath,
    role: "original",
  };
  const publicVariantObject: StorageObject = {
    bucket: "club-public",
    path: publicVariantPath,
    role: "public_variant",
  };
  const attemptedObjects: StorageObject[] = [];
  const createdObjects: StorageObject[] = [];
  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return problem(401, "unauthenticated", "Přihlášení vypršelo.");
  }
  let adminClient: ReturnType<typeof createSupabaseAdminClient>;
  try {
    // The secret client is constructed only after `media.manage` was verified above.
    adminClient = createSupabaseAdminClient();
  } catch {
    return problem(503, "storage-unavailable", "Soukromé úložiště není nyní dostupné.");
  }

  const { error: workflowError } = await adminClient.from("admin_external_workflows").insert({
    id: workflowId,
    operation_type: "media_upload",
    entity_id: mediaId,
    state: "started",
    created_by: userData.user.id,
  });
  if (workflowError) {
    await closeWorkflow(adminClient, workflowId, "failed");
    return problem(503, "workflow", "Nepodařilo se bezpečně zahájit auditovaný upload.");
  }

  let registered = false;
  try {
    attemptedObjects.push(originalObject);
    const originalUpload = await adminClient.storage
      .from("club-originals")
      .upload(originalPath, decoded.originalBytes, {
        contentType: decoded.mime,
        cacheControl: "0",
        upsert: false,
        metadata: storageMetadata(workflowId, mediaId, originalObject.role),
      });
    if (originalUpload.error) throw new Error("original-upload");
    createdObjects.push(originalObject);

    attemptedObjects.push(publicVariantObject);
    const variantUpload = await adminClient.storage
      .from("club-public")
      .upload(publicVariantPath, decoded.publicBytes, {
        contentType: "image/webp",
        cacheControl: "0",
        upsert: false,
        metadata: storageMetadata(workflowId, mediaId, publicVariantObject.role),
      });
    if (variantUpload.error) throw new Error("variant-upload");
    createdObjects.push(publicVariantObject);

    const { data: registerResult, error: registerError } = await supabase.rpc(
      "admin_register_media_asset",
      {
        p_id: mediaId,
        p_usage_target: fields.target,
        p_original_filename: safeFilename(file.name, mimeExtensions[decoded.mime]),
        p_original_mime_type: decoded.mime,
        p_original_object_path: originalPath,
        p_object_path: publicVariantPath,
        p_size_bytes: decoded.publicBytes.byteLength,
        p_width: decoded.width,
        p_height: decoded.height,
        p_alt_text: fields.altText,
        p_source_note: fields.sourceNote || null,
        p_rights_holder: fields.rightsHolder || null,
        p_rights_status: fields.rightsConfirmed ? "approved" : "unknown",
        p_rights_confirmed: fields.rightsConfirmed,
      },
    );

    if (registerError || registerResult !== mediaId) {
      const { data: existingAsset, error: lookupError } = await supabase
        .from("media_assets")
        .select("id")
        .eq("id", mediaId)
        .maybeSingle();
      if (lookupError) {
        await closeWorkflow(adminClient, workflowId, "failed");
        return problem(
          503,
          "registration-uncertain",
          "Výsledek uložení nelze ověřit; soubory zůstaly soukromé.",
        );
      }
      if (!existingAsset) throw new Error("asset-registration");
      registered = true;
    } else {
      registered = true;
    }

    const completionState = await closeWorkflow(adminClient, workflowId, "completed");
    if (completionState !== "completed") {
      if (completionState !== "started") {
        return problem(
          503,
          "workflow-uncertain",
          "Stav auditního workflow nelze ověřit. Soubory zůstaly soukromé a vyžadují kontrolu.",
        );
      }
      const compensationState = await compensateUpload({
        adminClient,
        attemptedObjects,
        createdObjects,
        mediaId,
        registered,
        supabase,
        workflowId,
      });
      return problem(
        compensationState === "compensated" ? 503 : 500,
        "workflow-completion",
        compensationState === "compensated"
          ? "Upload byl vrácen, protože auditní workflow nešlo uzavřít. Zkuste to znovu."
          : "Upload se nepodařilo dokončit ani bezpečně vrátit. Záznam zůstal soukromý a vyžaduje kontrolu.",
      );
    }

    return NextResponse.json(
      {
        status: "ready",
        asset: {
          id: mediaId,
          previewUrl: `/api/admin/media/preview/${mediaId}`,
          altText: fields.altText,
          width: decoded.width,
          height: decoded.height,
          mimeType: "image/webp",
          rightsStatus: fields.rightsConfirmed ? "approved" : "unknown",
          rightsHolder: fields.rightsHolder || null,
          sourceNote: fields.sourceNote || null,
        },
      },
      { status: 201, headers: privateHeaders() },
    );
  } catch {
    const compensationState = await compensateUpload({
      adminClient,
      attemptedObjects,
      createdObjects,
      mediaId,
      registered,
      supabase,
      workflowId,
    });
    return problem(
      compensationState === "compensated" ? 500 : 503,
      "upload-failed",
      compensationState === "compensated"
        ? "Upload se nepodařilo uložit. Vytvořené soubory byly odstraněny."
        : "Upload selhal a kompenzace je neúplná. Záznam zůstal soukromý a vyžaduje kontrolu.",
    );
  }
}

function readUploadForm(formData: FormData) {
  const allowedKeys = new Set([
    "file",
    "target",
    "altText",
    "sourceNote",
    "rightsHolder",
    "rightsConfirmed",
  ]);
  for (const [key, value] of formData.entries()) {
    if (!allowedKeys.has(key)) return { success: false as const };
    if (key === "file" ? !(value instanceof File) : typeof value !== "string") {
      return { success: false as const };
    }
  }

  const fileValues = formData.getAll("file");
  const rightsValues = formData.getAll("rightsConfirmed");
  if (
    fileValues.length !== 1 ||
    !(fileValues[0] instanceof File) ||
    rightsValues.length > 1 ||
    rightsValues.some((value) => value !== "true" && value !== "false")
  ) {
    return { success: false as const };
  }

  const fieldsResult = uploadFieldsSchema.safeParse({
    target: singleField(formData, "target"),
    altText: cleanText(singleField(formData, "altText")),
    sourceNote: cleanText(singleField(formData, "sourceNote")),
    rightsHolder: cleanText(singleField(formData, "rightsHolder")),
    rightsConfirmed: rightsValues[0] === "true",
  });
  if (!fieldsResult.success) return { success: false as const };

  return { success: true as const, data: { file: fileValues[0], fields: fieldsResult.data } };
}

function singleField(formData: FormData, key: string) {
  const values = formData.getAll(key);
  if (values.length !== 1 || typeof values[0] !== "string") return "";
  return values[0];
}

function cleanText(value: string) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu, "").trim();
}

async function decodeAndConvert(file: File, target: z.infer<typeof usageTargetSchema>) {
  const declaredMime = file.type.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectMimeFromSignature(buffer);
  if (!detectedMime || detectedMime !== declaredMime) {
    return {
      success: false as const,
      status: 415,
      code: "format",
      message: "Typ souboru neodpovídá jeho obsahu. Použijte JPEG, PNG, WebP nebo statický AVIF.",
    };
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(buffer, {
      animated: true,
      failOn: "error",
      limitInputPixels: MAX_IMAGE_PIXELS,
    }).metadata();
  } catch {
    return {
      success: false as const,
      status: 400,
      code: "decode",
      message: "Obrázek je poškozený nebo ho nelze bezpečně dekódovat.",
    };
  }

  const expectedFormats: Record<UploadMime, string> = {
    "image/jpeg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "heif",
  };
  if (
    metadata.format !== expectedFormats[detectedMime] ||
    (metadata.pages ?? 1) > 1 ||
    metadata.width === undefined ||
    metadata.height === undefined
  ) {
    return {
      success: false as const,
      status: 415,
      code: "unsupported-image",
      message:
        "Podporujeme pouze statické rastrové obrázky. SVG, animace a vícestránkové soubory jsou blokované.",
    };
  }

  const rotated =
    metadata.orientation !== undefined && metadata.orientation >= 5 && metadata.orientation <= 8;
  const orientedWidth = rotated ? metadata.height : metadata.width;
  const orientedHeight = rotated ? metadata.width : metadata.height;
  if (
    orientedWidth < 1 ||
    orientedHeight < 1 ||
    orientedWidth > MAX_IMAGE_EDGE ||
    orientedHeight > MAX_IMAGE_EDGE ||
    orientedWidth * orientedHeight > MAX_IMAGE_PIXELS
  ) {
    return {
      success: false as const,
      status: 413,
      code: "dimensions",
      message: "Rozměry obrázku překračují povolený limit.",
    };
  }

  const targetResult = validateTargetDimensions(target, orientedWidth, orientedHeight);
  if (targetResult) return targetResult;

  const resizeTarget =
    target === "homepage_hero_desktop"
      ? { width: 1920, height: 840 }
      : target === "homepage_hero_mobile"
        ? { width: 960, height: 1200 }
        : null;

  try {
    let pipeline = sharp(buffer, {
      animated: false,
      failOn: "error",
      limitInputPixels: MAX_IMAGE_PIXELS,
    }).rotate();
    if (resizeTarget) {
      pipeline = pipeline.resize(resizeTarget.width, resizeTarget.height, {
        fit: "cover",
        position: "centre",
        withoutEnlargement: true,
      });
    } else {
      pipeline = pipeline.resize(1920, 1920, {
        fit: "inside",
        withoutEnlargement: true,
      });
    }
    const { data, info } = await pipeline.webp({ quality: 84, effort: 4 }).toBuffer({
      resolveWithObject: true,
    });
    if (
      data.byteLength < 1 ||
      data.byteLength > MAX_FILE_BYTES ||
      info.width < 1 ||
      info.height < 1 ||
      info.width > MAX_IMAGE_EDGE ||
      info.height > MAX_IMAGE_EDGE
    ) {
      return {
        success: false as const,
        status: 413,
        code: "output-size",
        message: "Optimalizovaná varianta překračuje povolené rozměry nebo velikost.",
      };
    }
    return {
      success: true as const,
      mime: detectedMime,
      originalBytes: buffer,
      publicBytes: data,
      width: info.width,
      height: info.height,
    };
  } catch {
    return {
      success: false as const,
      status: 400,
      code: "convert",
      message: "Obrázek se nepodařilo bezpečně optimalizovat.",
    };
  }
}

function validateTargetDimensions(
  target: z.infer<typeof usageTargetSchema>,
  width: number,
  height: number,
) {
  if (target === "homepage_hero_desktop") {
    if (width < 1280 || height < 560 || !withinRatio(width / height, 16 / 7)) {
      return {
        success: false as const,
        status: 422,
        code: "hero-desktop-dimensions",
        message: "Desktop hero musí mít nejméně 1280 × 560 px a poměr blízký 16:7.",
      };
    }
  } else if (target === "homepage_hero_mobile") {
    if (width < 640 || height < 800 || !withinRatio(width / height, 4 / 5)) {
      return {
        success: false as const,
        status: 422,
        code: "hero-mobile-dimensions",
        message: "Mobilní hero musí mít nejméně 640 × 800 px a poměr blízký 4:5.",
      };
    }
  }
  return null;
}

function withinRatio(actual: number, expected: number) {
  return Math.abs(actual - expected) <= expected * HERO_RATIO_TOLERANCE;
}

function detectMimeFromSignature(buffer: Buffer): UploadMime | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (isAvifContainer(buffer)) return "image/avif";
  return null;
}

function isAvifContainer(buffer: Buffer) {
  if (buffer.length < 16 || buffer.toString("ascii", 4, 8) !== "ftyp") return false;
  const boxSize = buffer.readUInt32BE(0);
  if (boxSize < 16 || boxSize > buffer.length || boxSize > 4096) return false;
  const brands = new Set<string>();
  for (let offset = 8; offset + 4 <= boxSize; offset += 4) {
    brands.add(buffer.toString("ascii", offset, offset + 4));
  }
  return brands.has("avif") || brands.has("avis");
}

function safeFilename(filename: string, extension: string) {
  const basename = filename.replace(/\\/gu, "/").split("/").at(-1) ?? "";
  const cleaned = basename
    .replace(/[\u0000-\u001f\u007f]/gu, "")
    .trim()
    .slice(0, 255);
  if (!cleaned) return `soubor.${extension}`;
  return cleaned;
}

function storageMetadata(workflowId: string, mediaId: string, role: string) {
  return { workflow_id: workflowId, media_id: mediaId, role };
}

async function compensateUpload({
  adminClient,
  attemptedObjects,
  createdObjects,
  mediaId,
  registered,
  supabase,
  workflowId,
}: {
  adminClient: ReturnType<typeof createSupabaseAdminClient>;
  attemptedObjects: readonly StorageObject[];
  createdObjects: readonly StorageObject[];
  mediaId: string;
  registered: boolean;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
  workflowId: string;
}): Promise<"compensated" | "failed"> {
  const workflowState = await readWorkflowState(adminClient, workflowId);
  if (workflowState !== "started") return "failed";

  if (registered) {
    const { data: archived, error: archiveError } = await supabase.rpc(
      "admin_archive_media_asset",
      {
        p_media_id: mediaId,
      },
    );
    if (archiveError || !archived) {
      await closeWorkflow(adminClient, workflowId, "failed");
      return "failed";
    }
  }

  const removed = await removeRequestObjects(adminClient, {
    attemptedObjects,
    createdObjects,
    mediaId,
    workflowId,
  });
  const finalState = removed ? "compensated" : "failed";
  const storedState = await closeWorkflow(adminClient, workflowId, finalState);
  return removed && storedState === finalState && finalState === "compensated"
    ? "compensated"
    : "failed";
}

async function removeRequestObjects(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  {
    attemptedObjects,
    createdObjects,
    mediaId,
    workflowId,
  }: {
    attemptedObjects: readonly StorageObject[];
    createdObjects: readonly StorageObject[];
    mediaId: string;
    workflowId: string;
  },
) {
  let allRemoved = true;
  for (const object of [...attemptedObjects].reverse()) {
    const uploadSucceeded = createdObjects.some(
      (created) => created.bucket === object.bucket && created.path === object.path,
    );
    const ownership = uploadSucceeded
      ? "owned"
      : await verifyRequestObject(adminClient, object, workflowId, mediaId);
    if (ownership === "absent") continue;
    if (ownership !== "owned") {
      allRemoved = false;
      continue;
    }

    const { error } = await adminClient.storage.from(object.bucket).remove([object.path]);
    if (error) {
      allRemoved = false;
      continue;
    }
    const verifiedGone = await verifyRequestObject(adminClient, object, workflowId, mediaId);
    if (verifiedGone !== "absent") allRemoved = false;
  }
  return allRemoved;
}

async function verifyRequestObject(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  object: StorageObject,
  workflowId: string,
  mediaId: string,
): Promise<"owned" | "absent" | "unknown"> {
  const separator = object.path.lastIndexOf("/");
  const folder = object.path.slice(0, separator);
  const filename = object.path.slice(separator + 1);
  const { data, error } = await adminClient.storage.from(object.bucket).list(folder, {
    limit: 100,
    search: filename,
  });
  if (error || !data) return "unknown";
  const entry = data.find((candidate) => candidate.name === filename);
  if (!entry) return "absent";
  const metadata = entry.metadata as Record<string, unknown> | null;
  if (
    metadata?.workflow_id === workflowId &&
    metadata.media_id === mediaId &&
    metadata.role === object.role
  ) {
    return "owned";
  }
  return "unknown";
}

async function closeWorkflow(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  workflowId: string,
  nextState: Exclude<WorkflowState, "started">,
): Promise<WorkflowState | null> {
  const { data, error } = await adminClient
    .from("admin_external_workflows")
    .update({ state: nextState })
    .eq("id", workflowId)
    .eq("state", "started")
    .select("state")
    .maybeSingle();
  if (!error && data?.state === nextState) return nextState;

  return readWorkflowState(adminClient, workflowId);
}

async function readWorkflowState(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  workflowId: string,
): Promise<WorkflowState | null> {
  const { data: current, error: lookupError } = await adminClient
    .from("admin_external_workflows")
    .select("state")
    .eq("id", workflowId)
    .maybeSingle();
  return lookupError ? null : (current?.state ?? null);
}

async function readBoundedBody(request: Request, limit: number) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  if (total === 0) return null;
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function isSameOrigin(request: Request) {
  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get("origin");
  if (!origin || origin !== requestOrigin) return false;
  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite === null || fetchSite === "same-origin";
}

function accessFailure(status: "unauthenticated" | "forbidden" | "unavailable") {
  if (status === "unauthenticated") return problem(401, "unauthenticated", "Přihlášení vypršelo.");
  if (status === "forbidden") return problem(403, "forbidden", "Nemáte oprávnění nahrávat média.");
  return problem(503, "unavailable", "Oprávnění nebo úložiště nejsou nyní dostupné.");
}

function problem(status: number, code: string, message: string) {
  return NextResponse.json(
    { status: "error", code, message },
    { status, headers: privateHeaders() },
  );
}

function privateHeaders() {
  return {
    "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate",
    Pragma: "no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
  };
}
