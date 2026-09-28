import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  MatchDetailContent,
  MatchesArchiveContent,
  MatchesContent,
} from "@/components/matches/matches-content";
import type { PublicMatchPresentationDto } from "@/features/matches/match-public-presentation";
import type {
  PublicMatchArchiveState,
  PublicMatchOverview,
  PublicMatchSection,
} from "@/features/matches/matches-data";

afterEach(cleanup);

const makeMatch = (
  overrides: Partial<PublicMatchPresentationDto> = {},
): PublicMatchPresentationDto => ({
  away: { isClub: false, name: "Soupeř FC" },
  competition: "Okresní přebor",
  halftimeScore: null,
  home: { isClub: true, name: "SPARTA Sosnová A" },
  kickoffAt: "2026-09-28T15:00:00Z",
  publicNote: null,
  score: null,
  season: { name: "2026/27", slug: "2026-27" },
  slug: "sparta-sosnova-souper",
  status: "scheduled",
  team: { isPubliclyLinkable: true, name: "SPARTA Sosnová A", slug: "a-tym" },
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
    const olderResult = makeMatch({
      away: { isClub: false, name: "TJ Starší" },
      score: { away: 0, home: 2 },
      slug: "sparta-sosnova-tj-starsi",
      status: "played",
    });
    const state: PublicMatchOverview = {
      recentResults: ready([latestResult, olderResult]),
      upcomingMatches: ready([nextMatch]),
    };

    render(<MatchesContent state={state} />);

    expect(screen.getByRole("heading", { level: 1, name: "Zápasy" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nadcházející zápasy" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Poslední výsledky" })).toBeInTheDocument();
    expect(screen.getAllByText("Okresní přebor")).toHaveLength(2);
    expect(screen.getAllByText("2026/27")).toHaveLength(3);
    expect(screen.getAllByText("Hřiště, Sosnová")).toHaveLength(3);
    expect(screen.getByText("3:1").closest("p")).toHaveAttribute("aria-label", "Skóre 3:1");
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/zapasy/sparta-sosnova-souper",
      "/zapasy/sparta-sosnova-tj-dlouhy-nazev",
      "/zapasy/sparta-sosnova-tj-starsi",
      "/zapasy/archiv",
    ]);
    expect(
      screen.getByText("Mimořádně dlouhý název okresní fotbalové soutěže"),
    ).toBeInTheDocument();
    expect(screen.queryByText("0:0")).not.toBeInTheDocument();
  });

  it.each([
    ["scheduled", "Naplánováno", null],
    ["played", "Odehráno", { away: 1, home: 3 }],
    ["postponed", "Odloženo", null],
    ["cancelled", "Zrušeno", null],
    ["abandoned", "Nedokončeno", null],
  ] as const)("renders the %s detail without inventing score", (status, label, score) => {
    const match = makeMatch({
      away: { isClub: true, name: "SPARTA Sosnová A" },
      home: { isClub: false, name: "Mimořádně dlouhý název soupeře" },
      score,
      season: null,
      status,
      venue: null,
    });

    render(<MatchDetailContent state={{ data: match, status: "ready" }} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Mimořádně dlouhý název soupeře – SPARTA Sosnová A",
    );
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryByText("2026/27")).not.toBeInTheDocument();
    expect(screen.queryByText("Hřiště, Sosnová")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "SPARTA Sosnová A" })).toHaveAttribute(
      "href",
      "/tymy/a-tym",
    );
    expect(screen.getByRole("link", { name: "Zpět na zápasy" })).toHaveAttribute("href", "/zapasy");
    if (score) {
      expect(screen.getByText("3:1")).toBeInTheDocument();
    } else {
      expect(screen.queryByLabelText(/^Skóre/)).not.toBeInTheDocument();
    }
  });

  it("renders a verified half-time score as semantic match information", () => {
    const match = makeMatch({
      halftimeScore: { away: 0, home: 1 },
      score: { away: 1, home: 2 },
      status: "played",
    });

    render(<MatchDetailContent state={{ data: match, status: "ready" }} />);

    expect(screen.getByText("Poločas").parentElement).toHaveTextContent("1:0");
  });

  it("shows only an active public team as a team link and includes public notes", () => {
    const match = makeMatch({
      publicNote: " Výkop byl přesunut na 18:00. ",
      team: { isPubliclyLinkable: false, name: "SPARTA Sosnová A", slug: "a-tym" },
    });

    render(<MatchDetailContent state={{ data: match, status: "ready" }} />);

    expect(screen.getByText("Informace").parentElement).toHaveTextContent(
      "Výkop byl přesunut na 18:00.",
    );
    expect(screen.getAllByText("SPARTA Sosnová A")).toHaveLength(2);
    expect(screen.queryByRole("link", { name: "SPARTA Sosnová A" })).not.toBeInTheDocument();
  });

  it("shows safe temporary error UI without displaying technical details", () => {
    render(<MatchDetailContent state={{ status: "error" }} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Zápas je dočasně nedostupný",
    );
    expect(screen.getByRole("alert")).not.toHaveTextContent("database");
    expect(screen.getByRole("link", { name: "Zpět na zápasy" })).toHaveAttribute("href", "/zapasy");
  });

  it("wraps long team, competition, and venue values in semantic match details", () => {
    const match = makeMatch({
      away: { isClub: false, name: "TJ Dlouhý Název Fotbalového Klubu Sosnová" },
      competition: "Mimořádně dlouhý název okresní fotbalové soutěže",
      home: { isClub: true, name: "SPARTA Sosnová A" },
      venue: { city: "Velmi dlouhé město Sosnová a okolí", name: "Hřiště s dlouhým názvem" },
    });

    render(<MatchDetailContent state={{ data: match, status: "ready" }} />);

    expect(screen.getByRole("group", { name: "Účastníci zápasu" })).toBeInTheDocument();
    expect(
      screen.getByText("Mimořádně dlouhý název okresní fotbalové soutěže"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Hřiště s dlouhým názvem, Velmi dlouhé město Sosnová a okolí"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("renders a truthful empty state for one section while the other remains available", () => {
    const state: PublicMatchOverview = {
      recentResults: ready([]),
      upcomingMatches: ready([makeMatch()]),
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
      recentResults: { status: "error" },
      upcomingMatches: ready([]),
    };

    render(<MatchesContent state={state} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Zápasová data jsou dočasně nedostupná");
    expect(screen.getByText("Další termín není zveřejněn")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Detail zápasu/ })).not.toBeInTheDocument();
  });

  it("renders empty states for both sections when there are no public matches", () => {
    render(<MatchesContent state={{ recentResults: ready([]), upcomingMatches: ready([]) }} />);

    expect(screen.getByText("Další termín není zveřejněn")).toBeInTheDocument();
    expect(screen.getByText("Výsledek není k dispozici")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Detail zápasu/ })).not.toBeInTheDocument();
  });
});

describe("matches archive content", () => {
  it("renders server page rows, detail slug links, and bounded pagination", () => {
    const state: PublicMatchArchiveState = {
      status: "ready",
      data: {
        items: [
          makeMatch({
            score: { away: 0, home: 2 },
            season: null,
            slug: "nejnovejsi-zapas",
            status: "played",
            venue: null,
          }),
          makeMatch({
            away: { isClub: true, name: "SPARTA Sosnová A" },
            home: { isClub: false, name: "Dlouhý Název Historického Soupeře" },
            competition: "Mimořádně dlouhý název soutěže",
            season: null,
            slug: "starsi-zapas",
            status: "postponed",
            venue: null,
          }),
        ],
        page: 2,
        pageSize: 20,
        total: 22,
        totalPages: 2,
      },
    };

    render(<MatchesArchiveContent state={state} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Archiv zápasů" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Drobečková navigace" })).toHaveTextContent(
      "DomůZápasyArchiv",
    );
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(
      screen
        .getAllByRole("link", { name: /Detail zápasu/ })
        .map((link) => link.getAttribute("href")),
    ).toContain("/zapasy/nejnovejsi-zapas");
    expect(screen.getByText("2:0")).toBeInTheDocument();
    expect(screen.getByText("Odloženo")).toBeInTheDocument();
    expect(screen.getByText("Mimořádně dlouhý název soutěže")).toBeInTheDocument();
    expect(screen.queryByText("2026/27")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Předchozí" })).toHaveAttribute(
      "href",
      "/zapasy/archiv",
    );
    expect(screen.queryByRole("link", { name: "Další" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Zpět na zápasy" })).toHaveAttribute("href", "/zapasy");
  });

  it("links page one to the normalized page-two URL", () => {
    const state: PublicMatchArchiveState = {
      status: "ready",
      data: {
        items: Array.from({ length: 20 }, (_, index) => makeMatch({ slug: `match-${index}` })),
        page: 1,
        pageSize: 20,
        total: 21,
        totalPages: 2,
      },
    };

    render(<MatchesArchiveContent state={state} />);

    expect(screen.getByRole("link", { name: "Další" })).toHaveAttribute(
      "href",
      "/zapasy/archiv?page=2",
    );
  });

  it.each([
    [{ status: "empty" }, "Archiv zatím neobsahuje zápasy"],
    [{ status: "out-of-range", page: 4, totalPages: 2 }, "Tato strana archivu není dostupná"],
    [{ status: "invalid-page" }, "Číslo strany není platné"],
    [{ status: "error" }, "Archiv je dočasně nedostupný"],
  ] as const)("renders the %s state without invented rows", (state, title) => {
    render(<MatchesArchiveContent state={state as PublicMatchArchiveState} />);

    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Zpět na zápasy" })).toHaveAttribute("href", "/zapasy");
  });
});
