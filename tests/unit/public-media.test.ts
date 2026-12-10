import { afterEach, describe, expect, it } from "vitest";

import { getPublicMediaUrl, publicMediaRecordSchema } from "@/features/media/public-media";

const originalEnvironment = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnvironment };
});

describe("public media URL kontrakt", () => {
  it("směruje veřejné médium přes validační aplikační endpoint", () => {
    expect(getPublicMediaUrl("11111111-1111-4111-8111-111111111111")).toBe(
      "/api/media/public/11111111-1111-4111-8111-111111111111",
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
