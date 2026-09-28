import { existsSync } from "node:fs";
import { join } from "node:path";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getState: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("@/features/matches/matches-cache", () => ({ getPublicMatchState: mocks.getState }));

import MatchDetailPage from "@/app/(public)/zapasy/[match-slug]/page";

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

const params = Promise.resolve({ "match-slug": "sparta-sosnova-souper" });

describe("match detail route contract", () => {
  it("resolves the same slug used by the listing detail link", async () => {
    mocks.getState.mockResolvedValue({ status: "error" });

    render(await MatchDetailPage({ params }));

    expect(mocks.getState).toHaveBeenCalledWith("sparta-sosnova-souper");
    expect(
      screen.getByRole("heading", { name: "Zápas je dočasně nedostupný" }),
    ).toBeInTheDocument();
    expect(mocks.notFound).not.toHaveBeenCalled();
  });

  it("uses Next notFound only for a real not-found state", async () => {
    mocks.getState.mockResolvedValue({ status: "not-found" });

    await expect(MatchDetailPage({ params })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledOnce();
  });

  it("does not add a parent or detail loading boundary that could stream before notFound", () => {
    expect(existsSync(join(process.cwd(), "app", "(public)", "zapasy", "loading.tsx"))).toBe(false);
    expect(
      existsSync(join(process.cwd(), "app", "(public)", "zapasy", "[match-slug]", "loading.tsx")),
    ).toBe(false);
  });
});
