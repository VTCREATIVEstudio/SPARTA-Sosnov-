import { NextResponse } from "next/server";

import { uuidSchema } from "@/lib/application/contracts";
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
    .select("id, object_path, mime_type")
    .eq("id", mediaId)
    .maybeSingle();

  if (
    mediaError ||
    !media ||
    !publicRasterMimeTypes.has(media.mime_type) ||
    !isSafeObjectPath(media.object_path)
  ) {
    return unavailableMedia();
  }

  const { data: image, error: imageError } = await supabase.storage
    .from("club-public")
    .download(media.object_path);
  if (imageError || !image) return unavailableMedia();

  return new Response(image, {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Disposition": `inline; filename="${media.id}.${mediaExtension(media.mime_type)}"`,
      "Content-Length": String(image.size),
      "Content-Type": media.mime_type,
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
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

function unavailableMedia() {
  return NextResponse.json(
    { error: "Médium není veřejně dostupné." },
    {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}
