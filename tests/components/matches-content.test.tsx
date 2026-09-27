import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { MatchesContent } from "@/components/matches/matches-content";
import type { PublicMatchPresentationDto } from "@/features/matches/match-public-presentation";
import type { PublicMatchOverview, PublicMatchSection } from "@/features/matches/matches-data";

afterEach(cleanup);

const makeMatch = (
  overrides: Partial<PublicMatchPresentationDto> = {},
): PublicMatchPresentationDto => ({
  away: { isClub: false, name: "Soupeř FC" },
  competition: "Okresní přebor",
  home: { isClub: true, name: "SPARTA Sosnová A" },
  kickoffAt: "2026-09-28T15:00:00Z",
  score: null,
  season: { name: "2026/27", slug: "2026-27" },
  slug: "sparta-sosnova-souper",
  status: "scheduled",
  team: { name: "SPARTA Sosnová A", slug: "a-tym" },
  venue: { city: "Sosnová", name: "Hřiště" },
  ...overrides,
});

const ready = <T,>(data: T): PublicMatchSection<T> => ({ data, status: "ready" });

describe("matches content", () => {
  it("renders the next scheduled match and latest played score with slug links", () => {
    const nextMatch = makeMatch();
    const latestResult = makeMatch({
      away: { isClub: false, name: "TJ Dlouhý Název" },
      competition: "Mimořádně dlouhý název okresní fotbalové soutěže",
      home: { isClub: true, name: "SPARTA Sosnová A" },
      score: { away: 1, home: 3 },
      slug: "sparta-sosnova-tj-dlouhy-nazev",
      status: "played",
    });
    const state: PublicMatchOverview = {
      latestResult: ready(latestResult),
      nextMatch: ready(nextMatch),
    };

    render(<MatchesContent state={state} />);

    expect(screen.getByRole("heading", { level: 1, name: "Zápasy" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nejbližší zápas" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Poslední výsledek" })).toBeInTheDocument();
    expect(screen.getByText("Okresní přebor")).toBeInTheDocument();
    expect(screen.getAllByText("2026/27")).toHaveLength(2);
    expect(screen.getAllByText("Hřiště, Sosnová")).toHaveLength(2);
    expect(screen.getByText("3:1").closest("p")).toHaveAttribute("aria-label", "Skóre 3:1");
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/zapasy/sparta-sosnova-souper",
      "/zapasy/sparta-sosnova-tj-dlouhy-nazev",
    ]);
    expect(
      screen.getByText("Mimořádně dlouhý název okresní fotbalové soutěže"),
    ).toBeInTheDocument();
    expect(screen.queryByText("0:0")).not.toBeInTheDocument();
  });

  it("renders a truthful empty state for one section while the other remains available", () => {
    const state: PublicMatchOverview = {
      latestResult: ready(null),
      nextMatch: ready(makeMatch()),
    };

    render(<MatchesContent state={state} />);

    expect(screen.getByText("Výsledek není k dispozici")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Detail zápasu/ })).toHaveAttribute(
      "href",
      "/zapasy/sparta-sosnova-souper",
    );
    expect(screen.queryByText(/výsledek.*[0-9]:[0-9]/i)).not.toBeInTheDocument();
  });

  it("shows safe independent errors and empty states without inventing matches", () => {
    const state: PublicMatchOverview = {
      latestResult: { status: "error" },
      nextMatch: ready(null),
    };

    render(<MatchesContent state={state} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Zápasová data jsou dočasně nedostupná");
    expect(screen.getByText("Další termín není zveřejněn")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Detail zápasu/ })).not.toBeInTheDocument();
  });

  it("renders empty states for both sections when there are no public matches", () => {
    render(<MatchesContent state={{ latestResult: ready(null), nextMatch: ready(null) }} />);

    expect(screen.getByText("Další termín není zveřejněn")).toBeInTheDocument();
    expect(screen.getByText("Výsledek není k dispozici")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Detail zápasu/ })).not.toBeInTheDocument();
  });
});
