import { revalidatePath } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";

import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { MediaLibrary } from "@/components/admin/media-library";
import mediaStyles from "@/components/admin/media-library.module.css";
import {
  ADMIN_MEDIA_PAGE_SIZE,
  listAdminMediaAssets,
  summarizeAdminMediaReferences,
  type AdminMediaListQuery,
  type MediaReferenceSummary,
} from "@/data-access/admin-media";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/application/contracts";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

const querySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(["all", "active", "archived"]).catch("all"),
  target: z
    .enum(["all", "homepage_hero_desktop", "homepage_hero_mobile", "player_photo", "partner_logo"])
    .catch("all"),
  page: z.coerce.number().int().min(1).max(500).catch(1),
});

const updateMediaSchema = z.object({
  mediaId: uuidSchema,
  altText: z.string().trim().min(1).max(300),
  sourceNote: z.string().trim().max(500),
  rightsHolder: z.string().trim().max(180),
  rightsStatus: z.enum(["unknown", "approved", "rejected"]),
});

export default async function AdminMediaPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("media.manage");
  const params = await searchParams;
  const parsedQuery = querySchema.parse({
    q: getSingle(params.q),
    status: getSingle(params.status),
    target: getSingle(params.target),
    page: getSingle(params.page),
  });
  const supabase = await createSupabaseServerClient();
  const query: AdminMediaListQuery = parsedQuery;
  const firstResult = await listAdminMediaAssets(supabase, query);
  const total = firstResult.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_MEDIA_PAGE_SIZE));
  const activePage = Math.min(query.page, pageCount);
  const effectiveQuery = { ...query, page: activePage };
  const listResult =
    activePage === query.page || firstResult.error
      ? firstResult
      : await listAdminMediaAssets(supabase, effectiveQuery);

  const emptyReferences: MediaReferenceSummary = {
    known: false,
    labelsByMediaId: Object.fromEntries(
      listResult.rows.map((asset) => [asset.id, [] as readonly string[]]),
    ),
  };
  let references = emptyReferences;
  if (!listResult.error) {
    try {
      // This privileged reference summary is created only after media.manage was checked above.
      const adminClient = createSupabaseAdminClient();
      references = await summarizeAdminMediaReferences(
        adminClient,
        listResult.rows.map((asset) => asset.id),
      );
    } catch {
      references = emptyReferences;
    }
  }
  const hasReferenceError = !listResult.error && !references.known;
  const notice = getSingle(params.notice);
  const error = getSingle(params.error);
  const feedback = feedbackFor(notice, error);

  return (
    <AdminModuleShell
      title="Média"
      description="Ukládejte obrazové podklady do soukromé knihovny, doplňte jejich provenienci a ověřte každou vazbu před archivací."
    >
      <div className={mediaStyles.mediaPage}>
        <p className={mediaStyles.intro}>
          Veřejná varianta zůstává v privátním úložišti. Web ji může načíst až po schválení práv a
          připojení k publikovanému obsahu.
        </p>
        {hasReferenceError ? (
          <p className={`${mediaStyles.pageNotice} ${mediaStyles.pageNoticeError}`} role="alert">
            Vazby na použití se nepodařilo kompletně ověřit. Archivace zůstává vypnutá.
          </p>
        ) : null}
        <MediaLibrary
          archiveAction={archiveMediaAsset}
          assets={listResult.rows}
          feedback={feedback}
          listError={listResult.error ? "failed" : null}
          pageCount={pageCount}
          query={effectiveQuery}
          references={references}
          total={total}
          updateAction={updateMediaAsset}
        />
        <p className={mediaStyles.backLink}>
          <Link href="/admin">Zpět na přehled administrace</Link>
        </p>
      </div>
    </AdminModuleShell>
  );
}

async function updateMediaAsset(formData: FormData) {
  "use server";
  await requireAdminCapability("media.manage");
  const confirmedValues = formData.getAll("rightsConfirmed");
  if (
    confirmedValues.length > 1 ||
    confirmedValues.some((value) => value !== "yes") ||
    !formHasOnlyString(
      formData,
      ["mediaId", "altText", "sourceNote", "rightsHolder", "rightsStatus"],
      ["rightsConfirmed"],
    )
  ) {
    redirect("/admin/media?error=validation");
  }

  const parsed = updateMediaSchema.safeParse({
    mediaId: readString(formData, "mediaId"),
    altText: readString(formData, "altText"),
    sourceNote: readString(formData, "sourceNote"),
    rightsHolder: readString(formData, "rightsHolder"),
    rightsStatus: readString(formData, "rightsStatus"),
  });
  if (!parsed.success) redirect("/admin/media?error=validation");

  const rightsConfirmed = confirmedValues[0] === "yes";
  if (
    parsed.data.rightsStatus === "approved" &&
    (!rightsConfirmed ||
      !parsed.data.rightsHolder ||
      !parsed.data.sourceNote ||
      !parsed.data.altText)
  ) {
    redirect("/admin/media?error=rights");
  }
  if (rightsConfirmed && parsed.data.rightsStatus !== "approved") {
    redirect("/admin/media?error=validation");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_update_media_asset", {
    p_media_id: parsed.data.mediaId,
    p_alt_text: parsed.data.altText || null,
    p_source_note: parsed.data.sourceNote || null,
    p_rights_holder: parsed.data.rightsHolder || null,
    p_rights_status: parsed.data.rightsStatus,
    p_rights_confirmed: rightsConfirmed,
  });
  if (error || !data) redirect("/admin/media?error=update");

  revalidatePath("/admin/media");
  redirect("/admin/media?notice=metadata-saved");
}

async function archiveMediaAsset(formData: FormData) {
  "use server";
  await requireAdminCapability("media.manage");
  if (
    formData.getAll("confirmArchive").length !== 1 ||
    formData.get("confirmArchive") !== "yes" ||
    !formHasOnlyString(formData, ["mediaId", "confirmArchive"])
  ) {
    redirect("/admin/media?error=validation");
  }

  const parsedId = uuidSchema.safeParse(readString(formData, "mediaId"));
  if (!parsedId.success) redirect("/admin/media?error=validation");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_archive_media_asset", {
    p_media_id: parsedId.data,
  });
  if (error || !data) redirect("/admin/media?error=archive");

  revalidatePath("/admin/media");
  redirect("/admin/media?notice=media-archived");
}

function getSingle(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function readString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formHasOnlyString(
  formData: FormData,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
) {
  const allowedKeys = new Set([...requiredKeys, ...optionalKeys]);
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("$ACTION_")) continue;
    if (!allowedKeys.has(key)) return false;
    if (typeof value !== "string") return false;
  }
  if (requiredKeys.some((key) => formData.getAll(key).length !== 1)) return false;
  if (optionalKeys.some((key) => formData.getAll(key).length > 1)) return false;
  return true;
}

function feedbackFor(notice: string | undefined, error: string | undefined) {
  if (notice === "metadata-saved") {
    return { kind: "success" as const, message: "Metadata a stav práv byly uloženy." };
  }
  if (notice === "media-archived") {
    return {
      kind: "success" as const,
      message: "Médium bylo archivováno. Soubory zůstávají zachovány.",
    };
  }
  switch (error) {
    case "rights":
      return {
        kind: "error" as const,
        message: "Pro schválení práv potvrďte oprávnění a vyplňte držitele i zdroj.",
      };
    case "archive":
      return {
        kind: "error" as const,
        message: "Archivace nebyla provedena. Médium může být použité nebo už archivované.",
      };
    case "update":
      return { kind: "error" as const, message: "Metadata se nepodařilo uložit." };
    case "validation":
      return { kind: "error" as const, message: "Odeslané údaje neprošly validací." };
    default:
      return null;
  }
}
