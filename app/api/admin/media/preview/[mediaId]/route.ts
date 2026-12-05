import { NextResponse } from "next/server";

import { getAdminCapabilityAccess } from "@/features/admin/admin-access";
import { uuidSchema } from "@/lib/application/contracts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteContext = Readonly<{ params: Promise<{ mediaId: string }> }>;

export async function GET(_request: Request, { params }: RouteContext) {
  const { mediaId } = await params;
  if (!uuidSchema.safeParse(mediaId).success) return unavailableMedia();

  const mediaAccess = await getAdminCapabilityAccess("media.manage");
  const homepageOnly = mediaAccess.status !== "allowed";
  if (homepageOnly) {
    const contentAccess = await getAdminCapabilityAccess("content.manage");
    if (contentAccess.status !== "allowed") {
      if (contentAccess.status === "unauthenticated") {
        return unavailableMedia(401, "Přihlášení vypršelo.");
      }
      if (contentAccess.status === "unavailable") {
        return unavailableMedia(503, "Oprávnění nejsou nyní dostupná.");
      }
      return unavailableMedia(403, "Nemáte oprávnění k náhledu médií.");
    }
  }

  const supabase = await createSupabaseServerClient();
  if (homepageOnly) {
    const { data: attachedVersion, error: attachmentError } = await supabase
      .from("homepage_versions")
      .select("id")
      .in("version_status", ["draft", "published"])
      .or(`desktop_media_id.eq.${mediaId},mobile_media_id.eq.${mediaId}`)
      .limit(1)
      .maybeSingle();
    if (attachmentError || !attachedVersion) return unavailableMedia();
  }

  const { data: media, error: mediaError } = await supabase
    .from("media_assets")
    .select("bucket_id, object_path, mime_type")
    .eq("id", mediaId)
    .maybeSingle();
  if (
    mediaError ||
    !media ||
    media.bucket_id !== "club-public" ||
    media.mime_type !== "image/webp" ||
    media.object_path !== `assets/${mediaId}/public.webp`
  ) {
    return unavailableMedia();
  }

  const { data: image, error: imageError } = await supabase.storage
    .from("club-public")
    .download(media.object_path);
  if (imageError || !image) return unavailableMedia();

  return new Response(image, {
    headers: {
      ...privateHeaders(),
      "Content-Disposition": `inline; filename="${mediaId}.webp"`,
      "Content-Length": String(image.size),
      "Content-Type": "image/webp",
    },
  });
}

function unavailableMedia(status = 404, message = "Médium není dostupné pro náhled.") {
  return NextResponse.json(
    { error: "media_unavailable", message },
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
