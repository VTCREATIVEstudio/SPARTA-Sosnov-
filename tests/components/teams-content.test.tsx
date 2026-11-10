import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TeamDetailContent, TeamsContent } from "@/components/teams/teams-content";
import { teamDetailData, teamListItem } from "@/tests/fixtures/teams";

vi.mock("@/features/media/public-media", () => ({
  getPublicMediaUrl: () => "/team.webp",
}));

afterEach(cleanup);

describe("public teams content", () => {
  it("renders only supplied public teams and their current season", () => {
    const teamWithImage = {
      ...teamListItem,
      image: {
        altText: "A-tým SPARTA Sosnová",
        height: 800,
        id: "88888888-8888-4888-8888-888888888888",
        mimeType: "image/webp" as const,
        objectPath: "teams/a-tym.webp",
        width: 1200,
      },
    };
    render(<TeamsContent state={{ status: "ready", data: [teamWithImage] }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Týmy" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "SPARTA Sosnová A" })).toBeInTheDocument();
    expect(screen.getByText("Sezona 2026/27")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "A-tým SPARTA Sosnová" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Detail týmu SPARTA Sosnová A" })).toHaveAttribute(
      "href",
      "/tymy/a-tym",
    );
  });

  it("renders competition, current staff and membership fields with contextual player links", () => {
    render(
      <TeamDetailContent
        state={{
          status: "ready",
          data: {
            ...teamDetailData,
            team: {
              ...teamDetailData.team,
              teamSeason: { ...teamDetailData.team.teamSeason, description: "   " },
            },
          },
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "SPARTA Sosnová A" })).toBeInTheDocument();
    expect(screen.getByText("MACRON 8. liga — Českolipská 2026/27")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Oficiální stránka soutěže MACRON 8. liga — Českolipská 2026/27",
      }),
    ).toHaveAttribute("href", "https://example.com/soutez");
    expect(screen.getByText("Daniel Kýček")).toBeInTheDocument();
    expect(screen.getByText("Hlavní trenér")).toBeInTheDocument();
    expect(screen.getByText("Michal Podroužek")).toBeInTheDocument();
    expect(screen.getByText("Záložník")).toBeInTheDocument();
    expect(screen.getByText("Kapitán")).toBeInTheDocument();
    expect(screen.getByText("A-tým fotbalového klubu.")).toBeInTheDocument();
    expect(screen.getByText("Číslo dresu").parentElement).toHaveTextContent("Číslo dresu 11");
    expect(screen.getByRole("link", { name: /Michal Podroužek/ })).toHaveAttribute(
      "href",
      "/hraci/michal-podrouzek",
    );
  });

  it("withholds the legacy presidency role while keeping coaching staff", () => {
    const legacyMember = {
      ...teamDetailData.team.staff[0],
      displayName: "Testovací člen vedení",
      roleKey: "president",
    };

    render(
      <TeamDetailContent
        state={{
          status: "ready",
          data: {
            ...teamDetailData,
            team: { ...teamDetailData.team, staff: [legacyMember, ...teamDetailData.team.staff] },
          },
        }}
      />,
    );

    expect(screen.queryByText(legacyMember.displayName)).not.toBeInTheDocument();
    expect(screen.queryByText("Prezident")).not.toBeInTheDocument();
    expect(screen.getByText("Hlavní trenér")).toBeInTheDocument();
  });

  it("renders explicit empty and safe error states", () => {
    render(<TeamsContent state={{ status: "ready", data: [] }} />);
    expect(screen.getByText("Žádný tým není zveřejněn")).toBeInTheDocument();
    cleanup();

    render(<TeamsContent state={{ status: "error" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Týmy jsou dočasně nedostupné");
    cleanup();

    render(<TeamDetailContent state={{ status: "error" }} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Tým je dočasně nedostupný" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Data týmu nelze načíst");
    cleanup();

    render(
      <TeamDetailContent
        state={{ status: "ready", data: { ...teamDetailData, competitions: [] } }}
      />,
    );
    expect(screen.getByText("Soutěž není zveřejněna")).toBeInTheDocument();
  });
});
