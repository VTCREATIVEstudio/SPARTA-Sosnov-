import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getState: vi.fn() }));

vi.mock("@/features/matches/matches-cache", () => ({
  getPublicMatchArchiveState: mocks.getState,
}));
vi.mock("@/lib/env", () => ({ getSiteUrl: () => new URL("https://sparta.example/") }));

import MatchesArchivePage, {
  generateMetadata,
  revalidate,
} from "@/app/(public)/zapasy/archiv/page";

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("matches archive route contract", () => {
  it("passes the URL page parameter to the server data state", async () => {
    mocks.getState.mockResolvedValue({ status: "empty" });

    render(await MatchesArchivePage({ searchParams: Promise.resolve({ page: "2" }) }));

    expect(mocks.getState).toHaveBeenCalledWith("2");
    expect(screen.getByRole("heading", { name: "Archiv zápasů" })).toBeInTheDocument();
    expect(revalidate).toBe(300);
  });

  it("uses metadata for the normalized page query", async () => {
    mocks.getState.mockResolvedValue({
      status: "ready",
      data: { items: [], page: 2, pageSize: 20, total: 21, totalPages: 2 },
    });

    await expect(
      generateMetadata({ searchParams: Promise.resolve({ page: "2" }) }),
    ).resolves.toMatchObject({
      alternates: { canonical: "https://sparta.example/zapasy/archiv?page=2" },
      robots: { index: false },
    });
    expect(mocks.getState).toHaveBeenCalledWith("2");
  });
});
