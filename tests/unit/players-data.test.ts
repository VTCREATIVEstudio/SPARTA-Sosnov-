import { describe, expect, it } from "vitest";

import { readPublicPlayer, readPublicPlayers } from "@/features/players/players-data";
import { ApplicationError } from "@/lib/application/errors";
import { publicPlayer } from "@/tests/fixtures/players";

describe("players state boundary", () => {
  it("keeps an empty list distinct from a data failure", async () => {
    expect(await readPublicPlayers(async () => [])).toEqual({ status: "ready", data: [] });
    expect(
      await readPublicPlayers(async () => {
        throw new Error("database detail");
      }),
    ).toEqual({ status: "error" });
  });

  it("only treats absent or invalid slugs as not found", async () => {
    expect(await readPublicPlayer(async () => publicPlayer)).toEqual({
      status: "ready",
      data: publicPlayer,
    });
    for (const code of ["NOT_FOUND", "INVALID_INPUT"] as const) {
      expect(
        await readPublicPlayer(async () => {
          throw new ApplicationError(code, "private");
        }),
      ).toEqual({ status: "not-found" });
    }
    expect(
      await readPublicPlayer(async () => {
        throw new Error("private");
      }),
    ).toEqual({ status: "error" });
  });
});
