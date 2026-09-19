import { render, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { about, settings } from "@/tests/fixtures/club";
import { teamListItem } from "@/tests/fixtures/teams";

const mocks = vi.hoisted(() => ({ settings: vi.fn(), about: vi.fn(), teams: vi.fn() }));
vi.mock("@/features/club/club-cache", () => ({
  getClubSettings: mocks.settings,
  getClubAbout: mocks.about,
}));
vi.mock("@/features/teams/teams-cache", () => ({
  getPublicTeamsState: mocks.teams,
}));
vi.mock("@/lib/env", () => ({ getSiteUrl: () => new URL("https://sparta.example/") }));

import ClubPage, { generateMetadata as clubMetadata } from "@/app/(public)/klub/page";
import ContactPage, { generateMetadata as contactMetadata } from "@/app/(public)/kontakt/page";
import sitemap from "@/app/sitemap";

beforeEach(() => {
  mocks.settings.mockResolvedValue({ status: "ready", data: settings });
  mocks.about.mockResolvedValue({ status: "ready", data: about });
  mocks.teams.mockResolvedValue({ status: "ready", data: [teamListItem] });
});
afterEach(cleanup);

describe("public page orchestration and SEO", () => {
  it("only indexes readable club text when site settings are unavailable", async () => {
    mocks.settings.mockResolvedValue({ status: "error" });
    mocks.about.mockResolvedValue({ status: "ready", data: about });
    expect(await clubMetadata()).toMatchObject({ robots: { index: true } });
    expect((await sitemap()).map((entry) => entry.url)).toEqual([
      "https://sparta.example/",
      "https://sparta.example/klub",
      "https://sparta.example/tymy",
      "https://sparta.example/tymy/a-tym",
    ]);
    for (const body of [{}, { html: "unsupported" }]) {
      mocks.about.mockResolvedValue({ status: "ready", data: { ...about, body } });
      expect(await clubMetadata()).toMatchObject({ robots: { index: false } });
      expect((await sitemap()).map((entry) => entry.url)).toEqual([
        "https://sparta.example/",
        "https://sparta.example/tymy",
        "https://sparta.example/tymy/a-tym",
      ]);
    }
  });
  it("renders data-backed routes and distinct canonical metadata", async () => {
    render(await ClubPage());
    expect(screen.getByText("Zveřejněný klubový text.")).toBeInTheDocument();
    expect(await clubMetadata()).toMatchObject({
      title: { absolute: about.metaTitle },
      alternates: { canonical: "https://sparta.example/klub" },
      robots: { index: true },
    });
    cleanup();
    render(await ContactPage());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Kontakt");
    expect(await contactMetadata()).toMatchObject({
      title: { absolute: "Kontakt | Testovací klub" },
      alternates: { canonical: "https://sparta.example/kontakt" },
    });
    expect((await sitemap()).map((entry) => entry.url)).toEqual([
      "https://sparta.example/",
      "https://sparta.example/klub",
      "https://sparta.example/kontakt",
      "https://sparta.example/tymy",
      "https://sparta.example/tymy/a-tym",
    ]);
  });
  it("renders safe noindex failure states and excludes them from sitemap", async () => {
    mocks.settings.mockResolvedValue({ status: "error" });
    mocks.about.mockResolvedValue({ status: "error" });
    render(await ClubPage());
    expect(screen.getByRole("alert")).toHaveTextContent("Data webu jsou dočasně nedostupná");
    cleanup();
    render(await ContactPage());
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(await clubMetadata()).toMatchObject({ robots: { index: false } });
    expect(await contactMetadata()).toMatchObject({ robots: { index: false } });
    expect((await sitemap()).map((entry) => entry.url)).toEqual([
      "https://sparta.example/",
      "https://sparta.example/tymy",
      "https://sparta.example/tymy/a-tym",
    ]);
  });
});
