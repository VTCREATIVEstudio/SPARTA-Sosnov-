import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StandingsContent } from "@/components/standings/standings-content";
import { StatisticsContent } from "@/components/standings/statistics-content";
import type { PublicStandingsState } from "@/features/standings/standings-data";

afterEach(cleanup);

const readyState: PublicStandingsState = {
  status: "ready",
  data: {
    competitionName: "MACRON 8. liga — Českolipská",
    competitionSlug: "macron-8-liga",
    editions: [{ displayName: "MACRON 8. liga — Českolipská", slug: "macron-8-liga" }],
    seasonName: "2026/27",
    standings: [
      {
        displayName: "TJ Soupeř",
        drawn: 1,
        goalDifference: 3,
        goalsAgainst: 2,
        goalsFor: 5,
        isClubTeam: false,
        lost: 1,
        played: 4,
        points: 7,
        position: 1,
        won: 2,
      },
      {
        displayName: "SPARTA Sosnová A",
        drawn: 2,
        goalDifference: -4,
        goalsAgainst: 9,
        goalsFor: 5,
        isClubTeam: true,
        lost: 2,
        played: 6,
        points: 8,
        position: 3,
        won: 2,
      },
    ],
  },
};

describe("standings and statistics content", () => {
  it("renders database positions and stored values in a semantic table and marks the club row", () => {
    render(<StandingsContent state={readyState} />);

    const table = screen.getByRole("table", { name: /MACRON 8\. liga/ });
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((header) => header.textContent),
    ).toEqual(["1", "3"]);
    expect(within(table).getByText("SPARTA Sosnová A")).toBeInTheDocument();
    expect(within(table).getByText("SPARTA")).toBeInTheDocument();
    expect(within(table).getByText("5:9")).toBeInTheDocument();
    expect(within(table).getByText("-4")).toBeInTheDocument();
    expect(within(table).getByText("8")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Tabulka soutěže/ })).toHaveAttribute(
      "tabindex",
      "0",
    );
  });

  it("shows truthful empty and generic error states without database details", () => {
    const { rerender } = render(<StandingsContent state={{ status: "empty" }} />);
    expect(screen.getByText(/veřejné ověřené řádky tabulky/)).toBeInTheDocument();

    rerender(<StandingsContent state={{ status: "error" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Zkuste stránku načíst později.");
  });

  it("shows no fabricated statistics when there is no authoritative source", () => {
    render(<StatisticsContent state={{ status: "empty" }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Statistiky" })).toBeInTheDocument();
    expect(screen.getByText(/nemá schválený veřejný zdroj/)).toBeInTheDocument();
  });
});
