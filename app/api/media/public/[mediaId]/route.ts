import { NextResponse } from "next/server";

import { uuidSchema } from "@/lib/application/contracts";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

type RouteContext = Readonly<{ params: Promise<{ mediaId: string }> }>;
const publicRasterMimeTypes = new Set(["image/avif", "image/jpeg", "image/png", "image/webp"]);

export async function GET(_request: Request, { params }: RouteContext) {
  const { mediaId } = await params;
  if (!uuidSchema.safeParse(mediaId).success) return unavailableMedia();

  const supabase = createSupabasePublicClient();
  const { data: media, error: mediaError } = await supabase
    .from("media_assets")
    .select("id, bucket_id, object_path, mime_type, status, rights_status")
    .eq("id", mediaId)
    .maybeSingle();

  if (
    mediaError ||
    !media ||
    media.bucket_id !== "club-public" ||
    media.status !== "active" ||
    media.rights_status !== "approved" ||
    !publicRasterMimeTypes.has(media.mime_type) ||
    !isSafeObjectPath(media.object_path)
  ) {
    return unavailableMedia();
  }

  let adminClient: ReturnType<typeof createSupabaseAdminClient>;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return unavailableMedia(503);
  }

  const { data: image, error: imageError } = await adminClient.storage
    .from("club-public")
    .download(media.object_path);
  if (imageError || !image) return unavailableMedia();

  return new Response(image, {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "CDN-Cache-Control": "no-store",
      "Content-Disposition": `inline; filename="${media.id}.${mediaExtension(media.mime_type)}"`,
      "Content-Length": String(image.size),
      "Content-Type": media.mime_type,
      "Surrogate-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Vercel-CDN-Cache-Control": "no-store",
    },
  });
}

function isSafeObjectPath(value: string) {
  return (
    value.length > 0 &&
    value.length <= 512 &&
    !value.startsWith("/") &&
    !value.includes("\\") &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !value.split("/").some((part) => part === "" || part === "." || part === "..")
  );
}

function mediaExtension(mimeType: string) {
  switch (mimeType) {
    case "image/avif":
      return "avif";
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    default:
      return "webp";
  }
}

function unavailableMedia(status = 404) {
  return NextResponse.json(
    { error: "Médium není veřejně dostupné." },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "CDN-Cache-Control": "no-store",
        "Surrogate-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
        "Vercel-CDN-Cache-Control": "no-store",
      },
    },
  );
}
