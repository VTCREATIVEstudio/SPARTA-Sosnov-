import { render, screen } from "@testing-library/react";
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
