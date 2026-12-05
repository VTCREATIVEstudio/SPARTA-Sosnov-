"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import type {
  HomepageActionState,
  HomepageAdminState,
  HomepageCopy,
  HomepageMedia,
  HomepageVersion,
} from "@/components/admin/homepage-editor";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ctaHrefSchema = z.enum(["/klub", "/zapasy", "/kontakt", "/tym/a-tym"]);
const mediaRecordSchema = z
  .object({
    alt_text: z.string().nullable(),
    height: z.number().int().positive().nullable(),
    id: z.uuid(),
    mime_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
    rights_holder: z.string().nullable(),
    rights_status: z.enum(["unknown", "approved", "rejected"]),
    source_note: z.string().nullable(),
    width: z.number().int().positive().nullable(),
  })
  .strict();
const homepageVersionRecordSchema = z
  .object({
    cta_href: ctaHrefSchema,
    cta_label: z.string().min(2).max(40),
    created_at: z.iso.datetime({ offset: true }),
    desktop_media: mediaRecordSchema.nullable(),
    eyebrow: z.string().min(3).max(80),
    id: z.uuid(),
    lead: z.string().min(10).max(300),
    mobile_media: mediaRecordSchema.nullable(),
    published_at: z.iso.datetime({ offset: true }).nullable(),
    title: z.string().min(3).max(80),
    version_number: z.number().int().positive(),
    version_status: z.enum(["draft", "published", "archived"]),
  })
  .strict();

const fallbackCopy: HomepageCopy = {
  ctaHref: "/klub",
  ctaLabel: "Poznat klub",
  eyebrow: "Oficiální klubový web",
  lead: "Aktuální a ověřené informace fotbalového klubu TJ Sparta Sosnová.",
  title: "SPARTA Sosnová",
};

function mapMedia(record: z.infer<typeof mediaRecordSchema> | null): HomepageMedia | null {
  if (!record) return null;
  return {
    altText: record.alt_text ?? "",
    height: record.height,
    id: record.id,
    mimeType: record.mime_type,
    previewUrl: `/api/admin/media/preview/${record.id}`,
    rightsHolder: record.rights_holder,
    rightsStatus: record.rights_status,
    sourceNote: record.source_note,
    width: record.width,
  };
}

function mapVersion(record: z.infer<typeof homepageVersionRecordSchema>): HomepageVersion {
  return {
    copy: {
      ctaHref: record.cta_href,
      ctaLabel: record.cta_label,
      eyebrow: record.eyebrow,
      lead: record.lead,
      title: record.title,
    },
    createdAt: record.created_at,
    desktopMedia: mapMedia(record.desktop_media),
    id: record.id,
    mobileMedia: mapMedia(record.mobile_media),
    publishedAt: record.published_at,
    status: record.version_status,
    versionNumber: record.version_number,
  };
}

export async function loadHomepageAdminState(): Promise<HomepageAdminState> {
  await requireAdminCapability("content.manage");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("homepage_versions")
    .select(
      `id, version_number, version_status, eyebrow, title, lead, cta_label, cta_href, created_at, published_at,
       desktop_media:media_assets!homepage_versions_desktop_media_id_fkey (id, alt_text, width, height, mime_type, rights_status, rights_holder, source_note),
       mobile_media:media_assets!homepage_versions_mobile_media_id_fkey (id, alt_text, width, height, mime_type, rights_status, rights_holder, source_note)`,
    )
    .order("version_number", { ascending: false })
    .limit(25);

  if (error) return { status: "error", message: "Historii homepage se nepodařilo načíst." };
  const parsed = homepageVersionRecordSchema.array().safeParse(data ?? []);
  if (!parsed.success) return { status: "error", message: "Data homepage nemají platný tvar." };
  const versions = parsed.data.map(mapVersion);
  return {
    draft: versions.find((version) => version.status === "draft") ?? null,
    fallbackCopy,
    fallbackDesktopUrl: "/images/hero/homepage-hero.webp",
    history: versions,
    published: versions.find((version) => version.status === "published") ?? null,
    status: "ready",
  };
}

function formText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function fieldErrors(error: z.ZodError) {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && result[key] === undefined) result[key] = issue.message;
  }
  return result;
}

function invalidAction(error: z.ZodError): HomepageActionState {
  return {
    fieldErrors: fieldErrors(error),
    message: "Opravte označená pole a zkuste to znovu.",
    status: "error",
  };
}

function actionFailure(message: string): HomepageActionState {
  return { message, status: "error" };
}

function actionSuccess(message: string): HomepageActionState {
  return { message, revision: randomUUID(), status: "success" };
}

function refreshHomepage() {
  revalidatePath("/");
  revalidatePath("/admin/homepage");
  revalidateTag("homepage", "max");
}

export async function saveHomepageDraft(
  _previousState: HomepageActionState,
  formData: FormData,
): Promise<HomepageActionState> {
  await requireAdminCapability("content.manage");
  const schema = z
    .object({
      ctaHref: ctaHrefSchema,
      ctaLabel: z.string().trim().min(2).max(40),
      desktopMediaId: z.union([z.uuid(), z.literal("")]).transform((value) => value || null),
      draftId: z.union([z.uuid(), z.literal("")]).transform((value) => value || null),
      eyebrow: z.string().trim().min(3).max(80),
      lead: z.string().trim().min(10).max(300),
      mobileMediaId: z.union([z.uuid(), z.literal("")]).transform((value) => value || null),
      title: z.string().trim().min(3).max(80),
    })
    .strict();
  const parsed = schema.safeParse({
    ctaHref: formText(formData, "ctaHref"),
    ctaLabel: formText(formData, "ctaLabel"),
    desktopMediaId: formText(formData, "desktopMediaId"),
    draftId: formText(formData, "draftId"),
    eyebrow: formText(formData, "eyebrow"),
    lead: formText(formData, "lead"),
    mobileMediaId: formText(formData, "mobileMediaId"),
    title: formText(formData, "title"),
  });
  if (!parsed.success) return invalidAction(parsed.error);

  const supabase = await createSupabaseServerClient();
  let draftId = parsed.data.draftId;
  if (!draftId) {
    const { data, error } = await supabase.rpc("admin_create_homepage_draft", {});
    if (error || !data) return actionFailure("Koncept se nepodařilo vytvořit.");
    draftId = data;
  }
  const { error } = await supabase.rpc("admin_save_homepage_draft", {
    p_cta_href: parsed.data.ctaHref,
    p_cta_label: parsed.data.ctaLabel,
    p_desktop_media_id: parsed.data.desktopMediaId,
    p_eyebrow: parsed.data.eyebrow,
    p_lead: parsed.data.lead,
    p_mobile_media_id: parsed.data.mobileMediaId,
    p_title: parsed.data.title,
    p_version_id: draftId,
  });
  if (error)
    return actionFailure("Koncept se nepodařilo uložit. Zkontrolujte schválení vybraných médií.");
  refreshHomepage();
  return actionSuccess("Koncept homepage byl uložen.");
}

export async function publishHomepageDraft(
  _previousState: HomepageActionState,
  formData: FormData,
): Promise<HomepageActionState> {
  await requireAdminCapability("content.manage");
  const parsed = z
    .object({ draftId: z.uuid(), publishConfirmed: z.literal("yes") })
    .strict()
    .safeParse({
      draftId: formText(formData, "draftId"),
      publishConfirmed: formText(formData, "publishConfirmed"),
    });
  if (!parsed.success) return actionFailure("Publikaci je nutné výslovně potvrdit.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_publish_homepage_draft", {
    p_confirmation: "PUBLIKOVAT",
    p_version_id: parsed.data.draftId,
  });
  if (error || !data)
    return actionFailure("Publikace se nezdařila. Ověřte desktopovou grafiku a potvrzení práv.");
  refreshHomepage();
  return actionSuccess("Nová verze homepage byla atomicky publikována.");
}

export async function restoreHomepageVersion(
  _previousState: HomepageActionState,
  formData: FormData,
): Promise<HomepageActionState> {
  await requireAdminCapability("content.manage");
  const parsed = z
    .object({ restoreConfirmed: z.literal("yes"), versionId: z.uuid() })
    .strict()
    .safeParse({
      restoreConfirmed: formText(formData, "restoreConfirmed"),
      versionId: formText(formData, "versionId"),
    });
  if (!parsed.success) return actionFailure("Návrat jako nový koncept je nutné výslovně potvrdit.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_restore_homepage_version", {
    p_version_id: parsed.data.versionId,
  });
  if (error || !data)
    return actionFailure("Verzi nelze obnovit; ověřte dostupnost jejích médií a práv.");
  refreshHomepage();
  return actionSuccess("Historická verze byla zkopírována do nového konceptu.");
}
