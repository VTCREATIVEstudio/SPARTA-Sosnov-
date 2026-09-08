import { beforeEach, describe, expect, it, vi } from "vitest";
import { about, settings } from "@/tests/fixtures/club";

const mocks = vi.hoisted(() => ({ settings: vi.fn(), about: vi.fn(), env: vi.fn() }));
vi.mock("next/cache", () => ({ unstable_cache: (read: () => unknown) => read }));
vi.mock("react", () => ({ cache: (read: () => unknown) => read }));
vi.mock("@/data-access/site", () => ({
  getPublicSiteSettings: mocks.settings,
  getPublicClubPageByKey: mocks.about,
}));
vi.mock("@/lib/env", () => ({ hasPublicSupabaseEnvironment: mocks.env }));

import { getClubAbout, getClubSettings } from "@/features/club/club-cache";
import { ApplicationError } from "@/lib/application/errors";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.env.mockReturnValue(true);
  mocks.settings.mockResolvedValue(settings);
  mocks.about.mockResolvedValue(about);
});

describe("club data boundary", () => {
  it("does not invoke readers when build-time public env is missing", async () => {
    mocks.env.mockReturnValue(false);
    expect(await getClubSettings()).toEqual({ status: "error" });
    expect(await getClubAbout()).toEqual({ status: "error" });
    expect(mocks.settings).not.toHaveBeenCalled();
    expect(mocks.about).not.toHaveBeenCalled();
  });
  it("selects the fixed about key, independent of its editable slug", async () => {
    expect(await getClubAbout()).toEqual({ status: "ready", data: about });
    expect(mocks.about).toHaveBeenCalledWith("about");
  });
  it("only absence is empty; a database failure stays an error with no detail", async () => {
    mocks.about.mockRejectedValueOnce(new ApplicationError("NOT_FOUND", "missing"));
    expect(await getClubAbout()).toEqual({ status: "ready", data: null });
    mocks.about.mockRejectedValueOnce(new Error("secret database detail"));
    expect(await getClubAbout()).toEqual({ status: "error" });
    mocks.settings.mockRejectedValueOnce(new Error("secret database detail"));
    expect(await getClubSettings()).toEqual({ status: "error" });
    expect(await getClubSettings()).toEqual({ status: "ready", data: settings });
  });
});
