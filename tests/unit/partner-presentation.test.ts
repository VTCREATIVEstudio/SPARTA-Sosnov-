import { describe, expect, it } from "vitest";

import { getHomepagePartnerPresentations } from "@/features/homepage/partner-presentation";

const tier = {
  displayOrder: 10,
  id: "11111111-1111-4111-8111-111111111111",
  name: "Partner",
  slug: "hlavni-partner",
} as const;

describe("homepage partnerský adapter", () => {
  it("zachová schválená loga a načte adresu z DB; ostatním zobrazí neutrální náhradní stav", () => {
    const result = getHomepagePartnerPresentations([
      {
        description: null,
        displayOrder: 10,
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        logo: null,
        name: "Avej VENDING s.r.o.",
        slug: "avej-vending",
        tier,
        websiteUrl: "https://neautoritativni.example",
      },
      {
        description: null,
        displayOrder: 20,
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        logo: null,
        name: "Obec Sosnová",
        slug: "obec-sosnova",
        tier,
        websiteUrl: null,
      },
      {
        description: null,
        displayOrder: 30,
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        logo: null,
        name: "VT CREATIVE studio",
        slug: "vt-creative-studio",
        tier,
        websiteUrl: "https://nepovoleny-odkaz.example",
      },
      {
        description: null,
        displayOrder: 40,
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        logo: null,
        name: "Neznámý partner",
        slug: "neznamy-partner",
        tier,
        websiteUrl: "https://example.com",
      },
      {
        description: null,
        displayOrder: 50,
        id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        logo: {
          altText: "Syntetické partnerské logo",
          height: 320,
          id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
          mimeType: "image/webp",
          objectPath: "assets/ffffffff-ffff-4fff-8fff-ffffffffffff/public.webp",
          width: 640,
        },
        name: "Dynamický partner",
        slug: "dynamicky-partner",
        tier,
        websiteUrl: null,
      },
    ]);

    expect(result.map((partner) => partner.slug)).toEqual([
      "avej-vending",
      "obec-sosnova",
      "vt-creative-studio",
      "neznamy-partner",
      "dynamicky-partner",
    ]);
    expect(result.map((partner) => partner.websiteUrl)).toEqual([
      "https://neautoritativni.example",
      null,
      "https://nepovoleny-odkaz.example",
      "https://example.com",
      null,
    ]);
    expect(result.map((partner) => partner.logoPath)).toEqual([
      "/partners/avej-vending.svg",
      "/partners/obec-sosnova.svg",
      "/partners/vt-creative.svg",
      "/partners/partner-placeholder.svg",
      "/api/media/public/ffffffff-ffff-4fff-8fff-ffffffffffff",
    ]);
  });
});
