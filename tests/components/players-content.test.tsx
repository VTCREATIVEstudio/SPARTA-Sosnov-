import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  PlayerDetailContent,
  PlayersContent,
  PlayersLoading,
} from "@/components/players/players-content";
import { publicPlayer } from "@/tests/fixtures/players";

vi.mock("@/features/media/public-media", () => ({ getPublicMediaUrl: () => "/player.webp" }));
afterEach(cleanup);

describe("players content", () => {
  it("renders public list and valid profile without private fields or statistics", () => {
    const list = render(<PlayersContent state={{ status: "ready", data: [publicPlayer] }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Hráči" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Profil hráče Michal Podroužek" })).toHaveAttribute(
      "href",
      "/hraci/michal-podrouzek",
    );
    expect(list.container.querySelector("[data-player-silhouette]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();

    const detail = render(<PlayerDetailContent state={{ status: "ready", data: publicPlayer }} />);
    expect(detail.container.querySelector("[data-player-silhouette]")).toHaveAttribute(
      "focusable",
      "false",
    );
    expect(screen.getByRole("heading", { level: 1, name: "Michal Podroužek" })).toBeInTheDocument();
    expect(screen.getByText("Číslo dresu 11")).toBeInTheDocument();
    expect(screen.getByText("Kapitán")).toBeInTheDocument();
    expect(screen.queryByText(/statistiky|datum narození|e-mail/i)).not.toBeInTheDocument();
  });

  it("renders safe empty, error and loading states", () => {
    render(<PlayersContent state={{ status: "ready", data: [] }} />);
    expect(screen.getByText("Žádný hráč není zveřejněn")).toBeInTheDocument();
    render(<PlayersContent state={{ status: "error" }} />);
    expect(screen.getByText("Hráči jsou dočasně nedostupní")).toBeInTheDocument();
    render(<PlayersLoading detail />);
    expect(screen.getByText("Načítání hráče")).toBeInTheDocument();
  });

  it("groups by team and keeps each membership's position and number with its team", () => {
    const multiTeamPlayer = {
      ...publicPlayer,
      memberships: [
        publicPlayer.memberships[0],
        {
          ...publicPlayer.memberships[0],
          isCaptain: false,
          jerseyNumber: 4,
          position: "defender" as const,
          teamName: "SPARTA Sosnová B",
          teamSlug: "b-tym",
        },
      ],
    };
    const otherPlayer = {
      ...publicPlayer,
      displayName: "Jan Novák",
      memberships: [
        { ...publicPlayer.memberships[0], teamName: "SPARTA Sosnová C", teamSlug: "c-tym" },
      ],
      slug: "jan-novak",
    };

    render(<PlayersContent state={{ status: "ready", data: [multiTeamPlayer, otherPlayer] }} />);

    const teamAGroup = screen.getByRole("region", { name: "SPARTA Sosnová A" });
    const teamBGroup = screen.getByRole("region", { name: "SPARTA Sosnová B" });
    const teamCGroup = screen.getByRole("region", { name: "SPARTA Sosnová C" });
    const profileLinkName = "Profil hráče Michal Podroužek";
    expect(within(teamAGroup).getByRole("link", { name: profileLinkName })).toHaveAttribute(
      "href",
      "/hraci/michal-podrouzek",
    );
    expect(within(teamBGroup).getByRole("link", { name: profileLinkName })).toHaveAttribute(
      "href",
      "/hraci/michal-podrouzek",
    );
    expect(
      within(teamCGroup).queryByRole("link", { name: profileLinkName }),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "SPARTA Sosnová A" })).getByText(
        "Záložník · Číslo dresu 11",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "SPARTA Sosnová B" })).getByText(
        "Obránce · Číslo dresu 4",
      ),
    ).toBeInTheDocument();
  });

  it("paginates unique player profiles without merging equal display names", () => {
    const sameNamePlayers = [
      ...Array.from({ length: 11 }, (_, index) => ({
        ...publicPlayer,
        slug: `test-player-${index + 1}`,
        displayName: `Test Player ${index + 1}`,
      })),
      { ...publicPlayer, slug: "zdenek-sames-8", displayName: "Zdeněk Sameš" },
      { ...publicPlayer, slug: "zdenek-sames-22", displayName: "Zdeněk Sameš" },
    ];

    const firstPage = render(
      <PlayersContent currentPage={1} state={{ status: "ready", data: sameNamePlayers }} />,
    );
    expect(
      within(firstPage.container).getByRole("link", { name: "Profil hráče Zdeněk Sameš" }),
    ).toHaveAttribute("href", "/hraci/zdenek-sames-8");
    firstPage.unmount();

    const secondPage = render(
      <PlayersContent currentPage={2} state={{ status: "ready", data: sameNamePlayers }} />,
    );
    expect(
      within(secondPage.container).getByRole("link", { name: "Profil hráče Zdeněk Sameš" }),
    ).toHaveAttribute("href", "/hraci/zdenek-sames-22");
    expect(
      within(secondPage.container).getByRole("navigation", {
        name: "Stránkování soupisky hráčů",
      }),
    ).toHaveTextContent("Strana 2 z 2");
  });

  it("replaces the decorative silhouette with an accessible public photo", () => {
    const { container } = render(
      <PlayerDetailContent
        state={{
          status: "ready",
          data: {
            ...publicPlayer,
            photo: {
              altText: "",
              height: 500,
              id: "00000000-0000-4000-8000-000000000001",
              mimeType: "image/webp",
              objectPath: "players/michal.webp",
              width: 400,
            },
          },
        }}
      />,
    );
    expect(
      screen.getByRole("img", { name: "Fotografie hráče Michal Podroužek" }),
    ).toBeInTheDocument();
    expect(container.querySelector("[data-player-silhouette]")).not.toBeInTheDocument();
  });
});
