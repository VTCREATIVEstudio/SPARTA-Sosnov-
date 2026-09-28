import { randomUUID } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

const t024DistDir = `.next/t024-${randomUUID()}`;

export default defineConfig({
  testDir: "./tests/t024-e2e",
  testMatch: "matches.spec.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node tests/e2e/fixtures/t024-public-api.mjs",
      url: "http://127.0.0.1:54330/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
      url: "http://127.0.0.1:3000/foundation",
      reuseExistingServer: false,
      env: {
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "t024-local-fixture-key",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54330",
        SPARTA_T024_NEXT_DIST_DIR: t024DistDir,
        SITE_URL: "http://127.0.0.1:3000",
      },
    },
  ],
});
