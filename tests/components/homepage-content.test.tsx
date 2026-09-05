import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { HomepageContent } from "@/components/homepage/homepage-content";
import type { HomepageData } from "@/features/homepage/homepage-data";

afterEach(cleanup);

const partnerTier = {
  displayOrder: 10,
  id: "11111111-1111-4111-8111-111111111111",
  name: "Hlavní partner",
  slug: "hlavni-partner",
} as const;

const baseData: HomepageData = {
  articles: { data: [], status: "ready" },
  events: { data: [], status: "ready" },
  latestResult: { data: null, status: "ready" },
  nextMatch: { data: null, status: "ready" },
  partners: { data: [], status: "ready" },
  siteSettings: {
    contact: {},
    defaultMetaDescription: "Oficiální klubový web.",
    defaultMetaTitle: "SPARTA Sosnová",
    favicon: null,
    featuredArticleId: null,
    featuredGalleryId: null,
    foundedYear: 1965,
    officialName: "SPARTA Sosnová",
    socialLinks: [],
  },
};

describe("veřejná homepage", () => {
  it("zobrazí schválený hero a věcné české empty stavy", () => {
    render(<HomepageContent data={baseData} />);

    expect(screen.getByRole("heading", { level: 1, name: "SPARTA Sosnová" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aktuálně v klubu" })).toHaveAttribute(
      "href",
      "#aktualne",
    );
    expect(screen.getByText("Další zápas zatím není potvrzen")).toBeInTheDocument();
    expect(screen.getByText("Poslední výsledek není k dispozici")).toBeInTheDocument();
    expect(screen.getByText("Zatím bez novinek")).toBeInTheDocument();
    expect(screen.getByText("Žádné nadcházející události")).toBeInTheDocument();
  });

  it("zachová partnerské pořadí a pouze dva schválené externí odkazy", () => {
    const data: HomepageData = {
      ...baseData,
      partners: {
        data: [
          {
            description: null,
            displayOrder: 1,
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            logo: null,
            name: "Avej VENDING s.r.o.",
            slug: "avej-vending",
            tier: partnerTier,
            websiteUrl: null,
          },
          {
            description: null,
            displayOrder: 2,
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            logo: null,
            name: "Obec Sosnová",
            slug: "obec-sosnova",
            tier: partnerTier,
            websiteUrl: null,
          },
          {
            description: null,
            displayOrder: 3,
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            logo: null,
            name: "VT CREATIVE studio",
            slug: "vt-creative-studio",
            tier: partnerTier,
            websiteUrl: null,
          },
        ],
        status: "ready",
      },
    };

    render(<HomepageContent data={data} />);
    const partnerNames = ["Avej VENDING s.r.o.", "Obec Sosnová", "VT CREATIVE studio"];
    const partnerSection = screen
      .getByRole("heading", { level: 2, name: "Partneři" })
      .closest("section");

    expect(partnerSection).not.toBeNull();
    expect(
      within(partnerSection as HTMLElement)
        .getAllByRole("listitem")
        .map((element) => partnerNames.find((name) => element.textContent?.includes(name))),
    ).toEqual(partnerNames);
    expect(screen.getByRole("link", { name: /Avej VENDING/ })).toHaveAttribute(
      "href",
      "https://www.avejvending.cz/",
    );
    expect(screen.getByRole("link", { name: /Obec Sosnová/ })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.queryByRole("link", { name: /VT CREATIVE/ })).not.toBeInTheDocument();
  });

  it("izoluje chybu novinek a zachová ostatní dostupné sekce", () => {
    const data: HomepageData = {
      ...baseData,
      articles: {
        error: { code: "DATA_ACCESS_FAILED", message: "Data se nepodařilo načíst." },
        status: "error",
      },
    };

    render(<HomepageContent data={data} />);

    expect(screen.getByRole("alert", { name: "Novinky se nepodařilo načíst" })).toBeInTheDocument();
    expect(screen.getByText("Žádné nadcházející události")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "TJ Sparta Sosnová" }),
    ).toBeInTheDocument();
  });
});
