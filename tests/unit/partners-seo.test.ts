import { describe, expect, it } from "vitest";

import { createPartnersMetadata } from "@/features/partners/partners-seo";

describe("partners SEO", () => {
  it("indexuje jen dostupný veřejný obsah a zachová canonical", () => {
    const url = new URL("https://sparta.example/");
    const ready = createPartnersMetadata({ status: "ready", groups: [] }, url);
    const empty = createPartnersMetadata({ status: "empty" }, url);
    expect(ready.alternates).toEqual({ canonical: "https://sparta.example/partneri" });
    expect(ready.robots).toEqual({ follow: true, index: true });
    expect(empty.robots).toEqual({ follow: true, index: false });
  });
});
