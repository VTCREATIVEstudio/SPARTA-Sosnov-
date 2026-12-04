import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getUser: vi.fn(),
  hasPublicEnvironment: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  hasPublicSupabaseEnvironment: mocks.hasPublicEnvironment,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createServerClient,
}));

import { getAdminAccess } from "@/features/admin/admin-access";

describe("admin access session classification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.hasPublicEnvironment.mockReturnValue(true);
    mocks.createServerClient.mockResolvedValue({
      auth: { getUser: mocks.getUser },
    });
  });

  it("treats a missing Auth session as unauthenticated", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthSessionMissingError" },
    });

    await expect(getAdminAccess()).resolves.toEqual({ status: "unauthenticated" });
  });

  it("keeps other Auth failures unavailable", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthRetryableFetchError" },
    });

    await expect(getAdminAccess()).resolves.toEqual({ status: "unavailable" });
  });

  it("treats an empty user result without an error as unauthenticated", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(getAdminAccess()).resolves.toEqual({ status: "unauthenticated" });
  });
});
