// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

const mocks = vi.hoisted(() => ({
  adminClient: vi.fn(),
  download: vi.fn(),
  publicClient: vi.fn(),
  publicFrom: vi.fn(),
  storageFrom: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: mocks.adminClient,
}));
vi.mock("@/lib/supabase/public", () => ({
  createSupabasePublicClient: mocks.publicClient,
}));

import { GET } from "@/app/api/media/public/[mediaId]/route";

const mediaId = "e5200000-0000-4000-8000-000000000001";
const publishedMedia = {
  id: mediaId,
  bucket_id: "club-public",
  object_path: `assets/${mediaId}/public.webp`,
  mime_type: "image/webp",
  status: "active",
};

function setPublicMedia(data: typeof publishedMedia | null) {
  const query = {
    eq: vi.fn(),
    maybeSingle: vi.fn().mockResolvedValue({ data, error: null }),
    select: vi.fn(),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  mocks.publicFrom.mockReturnValue(query);
  mocks.publicClient.mockReturnValue({ from: mocks.publicFrom });
  return query;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.storageFrom.mockReturnValue({ download: mocks.download });
  mocks.adminClient.mockReturnValue({ storage: { from: mocks.storageFrom } });
  mocks.download.mockResolvedValue({ data: new Blob(["approved image"]), error: null });
});

describe("public media proxy route", () => {
  it("selects only anon-granted metadata and relies on RLS for approved rights", () => {
    const route = readFileSync("app/api/media/public/[mediaId]/route.ts", "utf8");
    const selectedColumns = route.match(/\.select\("([^"]+)"\)/)?.[1].split(", ") ?? [];
    const grants = readFileSync(
      "supabase/migrations/20261128085859_t031_sec_04_consolidated_database_security.sql",
      "utf8",
    );
    const anonMediaGrant = grants.match(
      /grant select \(([^)]+)\)\s+on table public\.media_assets to anon;/i,
    )?.[1];
    const grantedColumns = anonMediaGrant?.split(",").map((column) => column.trim()) ?? [];
    const publicMediaPolicy = readFileSync(
      "supabase/migrations/20261210120000_goal01_active_partner_tier_media.sql",
      "utf8",
    );

    expect(selectedColumns.length).toBeGreaterThan(0);
    expect(anonMediaGrant).toBeDefined();
    expect(selectedColumns.every((column) => grantedColumns.includes(column))).toBe(true);
    expect(publicMediaPolicy).toMatch(/rights_status\s*=\s*'approved'/i);
  });

  it("serves only currently public metadata through the server-only Storage client", async () => {
    const query = setPublicMedia(publishedMedia);
    const response = await GET(new Request(`http://localhost/api/media/public/${mediaId}`), {
      params: Promise.resolve({ mediaId }),
    });

    expect(response.status).toBe(200);
    expect(query.eq).toHaveBeenCalledWith("id", mediaId);
    expect(mocks.adminClient).toHaveBeenCalledOnce();
    expect(mocks.storageFrom).toHaveBeenCalledWith("club-public");
    expect(mocks.download).toHaveBeenCalledWith(publishedMedia.object_path);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("cdn-cache-control")).toBe("no-store");
    expect(response.headers.get("vercel-cdn-cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).toBe("image/webp");
  });

  it("does not reach Storage when current RLS hides a deactivated partner logo", async () => {
    setPublicMedia(null);
    const response = await GET(new Request(`http://localhost/api/media/public/${mediaId}`), {
      params: Promise.resolve({ mediaId }),
    });

    expect(response.status).toBe(404);
    expect(mocks.adminClient).not.toHaveBeenCalled();
    expect(mocks.download).not.toHaveBeenCalled();
  });

  it("rejects inactive media even if a stale or misconfigured query returns the row", async () => {
    setPublicMedia({ ...publishedMedia, status: "inactive" });
    const response = await GET(new Request(`http://localhost/api/media/public/${mediaId}`), {
      params: Promise.resolve({ mediaId }),
    });

    expect(response.status).toBe(404);
    expect(mocks.adminClient).not.toHaveBeenCalled();
    expect(mocks.download).not.toHaveBeenCalled();
  });

  it("does not expose Storage on malformed IDs", async () => {
    const response = await GET(new Request("http://localhost/api/media/public/not-a-uuid"), {
      params: Promise.resolve({ mediaId: "not-a-uuid" }),
    });

    expect(response.status).toBe(404);
    expect(mocks.publicClient).not.toHaveBeenCalled();
    expect(mocks.adminClient).not.toHaveBeenCalled();
  });
});
