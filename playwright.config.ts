import { defineConfig, devices } from "@playwright/test";

import { requireLocalSupabaseTestTarget } from "./tests/helpers/supabase-test-target";

requireLocalSupabaseTestTarget(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

const productionServer = process.env.PLAYWRIGHT_SERVER_MODE === "production";

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: productionServer
      ? "npm run start -- --hostname 127.0.0.1 --port 3000"
      : "npm run dev -- --hostname 127.0.0.1 --port 3000",
    url: productionServer
      ? "http://127.0.0.1:3000/admin/login"
      : "http://127.0.0.1:3000/foundation",
    reuseExistingServer: false,
  },
});
