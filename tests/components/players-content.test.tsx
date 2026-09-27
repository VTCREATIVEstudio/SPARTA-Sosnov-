import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  PlayerDetailContent,
  PlayersContent,
  PlayersLoading,
} from "@/components/players/players-content";
import { publicPlayer } from "@/tests/fixtures/players";

vi.mock("@/features/media/public-media", () => ({ getPublicMediaUrl: () => "/player.webp" }));

describe("players content", () => {
  it("renders public list and valid profile without private fields or statistics", () => {
    render(<PlayersContent state={{ status: "ready", data: [publicPlayer] }} />);
    expect(screen.getByRole("heading", { level: 1, name: "Hráči" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Profil hráče Michal Podroužek" })).toHaveAttribute(
      "href",
      "/hraci/michal-podrouzek",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();

    render(<PlayerDetailContent state={{ status: "ready", data: publicPlayer }} />);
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

    expect(screen.getByRole("heading", { level: 2, name: "SPARTA Sosnová C" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Více týmů" })).toBeInTheDocument();
    const multiTeamGroup = screen.getByRole("region", { name: "Více týmů" });
    expect(
      within(multiTeamGroup).getAllByRole("link", { name: "Profil hráče Michal Podroužek" }),
    ).toHaveLength(1);
    const memberships = within(multiTeamGroup).getByRole("list", {
      name: "Aktuální týmy hráče Michal Podroužek",
    });
    expect(within(memberships).getByText("SPARTA Sosnová A").parentElement).toHaveTextContent(
      "Záložník · Číslo dresu 11",
    );
    expect(within(memberships).getByText("SPARTA Sosnová B").parentElement).toHaveTextContent(
      "Obránce · Číslo dresu 4",
    );
  });

  it("uses an accessible fallback description for a public photo without alt text", () => {
    render(
      <PlayerDetailContent
        state={{
          status: "ready",
          data: {
            ...publicPlayer,
            photo: {
              altText: "",
              height: 500,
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
  });
});
