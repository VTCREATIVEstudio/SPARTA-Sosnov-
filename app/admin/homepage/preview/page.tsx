import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import type { HomepageHeroCopy } from "@/components/homepage/homepage-hero";
import { HomepageHero } from "@/components/homepage/homepage-hero";
import { getAdminCapabilityAccess } from "@/features/admin/admin-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

const versionSchema = z
  .object({
    cta_href: z.enum(["/klub", "/zapasy", "/kontakt", "/tym/a-tym"]),
    cta_label: z.string().min(2).max(40),
    desktop_media_id: z.uuid().nullable(),
    eyebrow: z.string().min(3).max(80),
    lead: z.string().min(10).max(300),
    mobile_media_id: z.uuid().nullable(),
    title: z.string().min(3).max(80),
    version_status: z.enum(["draft", "published"]),
  })
  .strict();

export default async function HomepagePreviewPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  const access = await getAdminCapabilityAccess("content.manage");
  if (access.status === "unauthenticated") redirect("/admin/login");
  if (access.status !== "allowed") notFound();

  const params = await searchParams;
  const versionId = single(params.versionId);
  const variant = single(params.variant);
  const parsedVersionId = z.uuid().safeParse(versionId);
  if (!parsedVersionId.success || (variant !== "desktop" && variant !== "mobile")) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("homepage_versions")
    .select(
      "cta_href, cta_label, desktop_media_id, eyebrow, lead, mobile_media_id, title, version_status",
    )
    .eq("id", parsedVersionId.data)
    .maybeSingle();
  const parsed = versionSchema.safeParse(data);
  if (error || !parsed.success) notFound();

  const version = parsed.data;
  const selectedMediaId =
    variant === "mobile"
      ? (version.mobile_media_id ?? version.desktop_media_id)
      : version.desktop_media_id;
  const mediaPreviewUrl = selectedMediaId
    ? `/api/admin/media/preview/${encodeURIComponent(selectedMediaId)}`
    : undefined;
  const copy: HomepageHeroCopy = {
    ctaHref: version.cta_href,
    ctaLabel: version.cta_label,
    eyebrow: version.eyebrow,
    lead: version.lead,
    title: version.title,
  };

  return (
    <main>
      <HomepageHero
        copy={copy}
        desktopImageSrc={mediaPreviewUrl ?? "/images/hero/homepage-hero.webp"}
        unoptimized
      />
    </main>
  );
}

function single(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}
