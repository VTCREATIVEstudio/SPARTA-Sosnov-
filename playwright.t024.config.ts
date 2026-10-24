import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/t024-e2e",
  testMatch: "matches.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node tests/e2e/fixtures/t024-public-api.mjs",
      url: "http://127.0.0.1:54330/health",
      reuseExistingServer: false,
    },
    {
      command: "node scripts/start-t024-dev.mjs",
      url: "http://127.0.0.1:3000/foundation",
      reuseExistingServer: false,
      env: {
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_t024_local_fixture",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54330",
        SITE_URL: "http://127.0.0.1:3000",
      },
    },
  ],
});
