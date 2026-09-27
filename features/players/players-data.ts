import "server-only";

import type { PublicPlayerDto } from "@/data-access/players";
import { ApplicationError } from "@/lib/application/errors";

export type PublicPlayersState =
  Readonly<{ status: "ready"; data: readonly PublicPlayerDto[] }> | Readonly<{ status: "error" }>;

export type PublicPlayerState =
  | Readonly<{ status: "ready"; data: PublicPlayerDto }>
  | Readonly<{ status: "not-found" }>
  | Readonly<{ status: "error" }>;

export async function readPublicPlayers(
  read: () => Promise<PublicPlayerDto[]>,
): Promise<PublicPlayersState> {
  try {
    return { status: "ready", data: await read() };
  } catch {
    return { status: "error" };
  }
}

export async function readPublicPlayer(
  read: () => Promise<PublicPlayerDto>,
): Promise<PublicPlayerState> {
  try {
    return { status: "ready", data: await read() };
  } catch (error) {
    if (
      error instanceof ApplicationError &&
      (error.code === "NOT_FOUND" || error.code === "INVALID_INPUT")
    ) {
      return { status: "not-found" };
    }
    return { status: "error" };
  }
}
