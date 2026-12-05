import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Homepage, { generateMetadata } from "@/app/(public)/page";
import type { HomepageData } from "@/features/homepage/homepage-data";
import { ApplicationError } from "@/lib/application/errors";

const mocks = vi.hoisted(() => ({
  getHomepageData: vi.fn(),
  getHomepageSiteSettings: vi.fn(),
  getHomepageVersion: vi.fn(),
  hasPublicEnvironment: vi.fn(),
}));

vi.mock("@/features/homepage/homepage-cache", () => ({
  getCachedHomepageData: mocks.getHomepageData,
  getCachedHomepageSiteSettings: mocks.getHomepageSiteSettings,
  getCachedHomepageVersion: mocks.getHomepageVersion,
}));

vi.mock("@/lib/env", () => ({
  getSiteUrl: () => new URL("https://sparta.example/"),
  hasPublicSupabaseEnvironment: mocks.hasPublicEnvironment,
}));

const homepageData: HomepageData = {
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

beforeEach(() => {
  mocks.getHomepageData.mockReset().mockResolvedValue(homepageData);
  mocks.getHomepageSiteSettings.mockReset().mockResolvedValue(homepageData.siteSettings);
  mocks.getHomepageVersion.mockReset().mockResolvedValue(null);
  mocks.hasPublicEnvironment.mockReset();
});

afterEach(cleanup);

describe("homepage environment větev", () => {
  it("bez build-time public konfigurace vrátí bezpečný stav bez datového dotazu", async () => {
    mocks.hasPublicEnvironment.mockReturnValue(false);

    render(await Homepage());
    const metadata = await generateMetadata();

    expect(screen.getByRole("heading", { level: 1, name: "SPARTA Sosnová" })).toBeInTheDocument();
    expect(
      screen.getByRole("alert", { name: "Data webu jsou dočasně nedostupná" }),
    ).toHaveTextContent("Zkuste stránku načíst později.");
    expect(mocks.getHomepageData).not.toHaveBeenCalled();
    expect(mocks.getHomepageSiteSettings).not.toHaveBeenCalled();
    expect(metadata.title).toEqual({ absolute: "SPARTA Sosnová — oficiální klubový web" });
  });

  it("s úplnou public konfigurací zachová data-backed homepage", async () => {
    mocks.hasPublicEnvironment.mockReturnValue(true);

    render(await Homepage());

    expect(mocks.getHomepageData).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Poznat klub" })).toHaveAttribute("href", "/klub");
    expect(screen.queryByText("Další zápas zatím není potvrzen")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("alert", { name: "Data webu jsou dočasně nedostupná" }),
    ).not.toBeInTheDocument();
  });

  it("zobrazí chybový stav, když zdroj klubových nastavení selže", async () => {
    mocks.hasPublicEnvironment.mockReturnValue(true);
    mocks.getHomepageData.mockRejectedValue(
      new ApplicationError("DATA_ACCESS_FAILED", "Data se nepodařilo načíst."),
    );

    render(await Homepage());

    expect(
      screen.getByRole("alert", { name: "Klubová data se nepodařilo načíst" }),
    ).toHaveTextContent("Klubové údaje se nyní nepodařilo načíst.");
    expect(screen.queryByRole("link", { name: "Poznat klub" })).not.toBeInTheDocument();
  });
});
