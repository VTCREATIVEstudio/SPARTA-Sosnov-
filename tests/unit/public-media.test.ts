import { afterEach, describe, expect, it } from "vitest";

import { getPublicMediaUrl, publicMediaRecordSchema } from "@/features/media/public-media";

const originalEnvironment = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnvironment };
});

describe("public media URL kontrakt", () => {
  it("vytvoří kódovanou URL výhradně v public Storage bucketu", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_fixture";

    expect(getPublicMediaUrl("articles/večerní trénink.webp")).toBe(
      "https://example.supabase.co/storage/v1/object/public/club-public/articles/ve%C4%8Dern%C3%AD%20tr%C3%A9nink.webp",
    );
  });

  it.each(["/club-originals/photo.webp", "articles/../club-originals/photo.webp"])(
    "odmítne nebezpečnou object path %s před vytvořením DTO",
    (objectPath) => {
      expect(
        publicMediaRecordSchema.safeParse({
          alt_text: null,
          height: 900,
          id: "11111111-1111-4111-8111-111111111111",
          mime_type: "image/webp",
          object_path: objectPath,
          width: 1600,
        }).success,
      ).toBe(false);
    },
  );
});
