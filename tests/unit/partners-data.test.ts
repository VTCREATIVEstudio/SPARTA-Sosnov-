import { describe, expect, it } from "vitest";

import type { PublicPartnerListItemDto } from "@/data-access/partners";
import { groupApprovedPartners, readPublicPartners } from "@/features/partners/partners-data";

const mainTier = {
  displayOrder: 10,
  id: "11111111-1111-4111-8111-111111111111",
  name: "Hlavní partner",
  slug: "hlavni-partner",
} as const;
const officialTier = {
  displayOrder: 20,
  id: "22222222-2222-4222-8222-222222222222",
  name: "Oficiální partner",
  slug: "oficialni-partner",
} as const;

function partner(
  slug: string,
  name: string,
  tier: PublicPartnerListItemDto["tier"],
  displayOrder: number,
): PublicPartnerListItemDto {
  return {
    description: null,
    displayOrder,
    id: "33333333-3333-4333-8333-333333333333",
    logo: null,
    name,
    slug,
    tier,
    websiteUrl: "https://neautoritativni.example/",
  };
}

describe("veřejní partneři", () => {
  it("řadí partnery podle DB kategorií a pořadí a zachová jejich databázové URL", () => {
    const groups = groupApprovedPartners([
      partner("vt-creative-studio", "VT CREATIVE studio", officialTier, 30),
      partner("avej-vending", "Avej VENDING s.r.o.", mainTier, 10),
      partner("obec-sosnova", "Obec Sosnová", officialTier, 20),
      partner("neznamy", "Neznámý", officialTier, 5),
      partner("avej-vending", "Avej VENDING s.r.o.", { ...mainTier, slug: "nova-uroven" }, 0),
    ]);
    expect(groups.map((group) => group.name)).toEqual(["Hlavní partner", "Oficiální partner"]);
    expect(groups.map((group) => group.partners.map((item) => item.slug))).toEqual([
      ["avej-vending"],
      ["neznamy", "obec-sosnova", "vt-creative-studio"],
    ]);
    expect(groups[0].partners[0].logoPath).toBe("/partners/avej-vending.svg");
    expect(groups[0].partners[0].websiteUrl).toBe("https://neautoritativni.example/");
    expect(groups[1].partners[1].websiteUrl).toBe("https://neautoritativni.example/");
  });

  it("načte všechny stránky; prázdný a chybový stav rozliší", async () => {
    const first = partner("avej-vending", "Avej VENDING s.r.o.", mainTier, 10);
    const second = partner("obec-sosnova", "Obec Sosnová", officialTier, 20);
    const pages: number[] = [];
    const state = await readPublicPartners(async (page) => {
      pages.push(page);
      return { items: page === 1 ? [first] : [second], totalPages: 2 };
    });
    expect(pages).toEqual([1, 2]);
    expect(state.status).toBe("ready");
    expect(await readPublicPartners(async () => ({ items: [], totalPages: 0 }))).toEqual({
      status: "empty",
    });
    expect(
      await readPublicPartners(async () => {
        throw new Error("private DB detail");
      }),
    ).toEqual({ status: "error" });
  });

  it("při shodném pořadí kategorií nevytvoří duplicitní sekce", () => {
    const tiedTier = { ...officialTier, displayOrder: mainTier.displayOrder };
    const groups = groupApprovedPartners([
      partner("obec-sosnova", "Obec Sosnová", tiedTier, 0),
      partner("avej-vending", "Avej VENDING s.r.o.", mainTier, 10),
      partner("vt-creative-studio", "VT CREATIVE studio", tiedTier, 20),
    ]);
    expect(groups.map((group) => group.slug)).toEqual(["hlavni-partner", "oficialni-partner"]);
    expect(groups[1].partners.map((item) => item.slug)).toEqual([
      "obec-sosnova",
      "vt-creative-studio",
    ]);
  });
});
