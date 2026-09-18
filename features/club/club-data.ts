import "server-only";

import { getPublicClubPageByKey, getPublicSiteSettings } from "@/data-access/site";
import { ApplicationError } from "@/lib/application/errors";

export const clubReaders = {
  getSettings: getPublicSiteSettings,
  async getAbout() {
    try {
      return await getPublicClubPageByKey("about");
    } catch (error) {
      if (error instanceof ApplicationError && error.code === "NOT_FOUND") return null;
      throw error;
    }
  },
};

export type PublicSection<T> =
  Readonly<{ status: "ready"; data: T }> | Readonly<{ status: "error" }>;

export async function readPublicSection<T>(read: () => Promise<T>): Promise<PublicSection<T>> {
  try {
    return { status: "ready", data: await read() };
  } catch {
    return { status: "error" };
  }
}
