import { render, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { about, settings } from "@/tests/fixtures/club";
import { teamListItem } from "@/tests/fixtures/teams";
import { publicPlayer } from "@/tests/fixtures/players";

const mocks = vi.hoisted(() => ({
  settings: vi.fn(),
  about: vi.fn(),
  teams: vi.fn(),
  players: vi.fn(),
}));
vi.mock("@/features/club/club-cache", () => ({
  getClubSettings: mocks.settings,
  getClubAbout: mocks.about,
}));
vi.mock("@/features/teams/teams-cache", () => ({
  getPublicTeamsState: mocks.teams,
}));
vi.mock("@/features/players/players-cache", () => ({
  getPublicPlayersState: mocks.players,
}));
vi.mock("@/lib/env", () => ({
  isPreviewDeployment: () => false,
  getSiteUrl: () => new URL("https://sparta.example/"),
  hasPublicSupabaseEnvironment: () => false,
}));

import ClubPage, { generateMetadata as clubMetadata } from "@/app/(public)/klub/page";
import ContactPage, { generateMetadata as contactMetadata } from "@/app/(public)/kontakt/page";
import sitemap from "@/app/sitemap";

beforeEach(() => {
  mocks.settings.mockResolvedValue({ status: "ready", data: settings });
  mocks.about.mockResolvedValue({ status: "ready", data: about });
  mocks.teams.mockResolvedValue({ status: "ready", data: [teamListItem] });
  mocks.players.mockResolvedValue({ status: "ready", data: [publicPlayer] });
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
      "https://sparta.example/hraci",
      "https://sparta.example/hraci/michal-podrouzek",
    ]);
    for (const body of [{}, { html: "unsupported" }]) {
      mocks.about.mockResolvedValue({ status: "ready", data: { ...about, body } });
      expect(await clubMetadata()).toMatchObject({ robots: { index: false } });
      expect((await sitemap()).map((entry) => entry.url)).toEqual([
        "https://sparta.example/",
        "https://sparta.example/tymy",
        "https://sparta.example/tymy/a-tym",
        "https://sparta.example/hraci",
        "https://sparta.example/hraci/michal-podrouzek",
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
      "https://sparta.example/hraci",
      "https://sparta.example/hraci/michal-podrouzek",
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
      "https://sparta.example/hraci",
      "https://sparta.example/hraci/michal-podrouzek",
    ]);
  });
});
