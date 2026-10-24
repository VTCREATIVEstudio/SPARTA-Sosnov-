import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/t028-e2e",
  testMatch: "partners.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://127.0.0.1:3000", trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node tests/t028-e2e/public-api.mjs",
      url: "http://127.0.0.1:54333/health",
      reuseExistingServer: false,
    },
    {
      command: "node scripts/start-t025-dev.mjs",
      url: "http://127.0.0.1:3000/foundation",
      reuseExistingServer: false,
      env: {
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_t028_local_fixture",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54333",
        SITE_URL: "http://127.0.0.1:3000",
      },
    },
  ],
});
