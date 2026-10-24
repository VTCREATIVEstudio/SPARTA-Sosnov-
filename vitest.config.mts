import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    exclude: [
      "node_modules/**",
      "tests/e2e/**",
      "tests/t024-e2e/**",
      "tests/t025-e2e/**",
      "tests/t026-e2e/**",
      "tests/t027-e2e/**",
      "tests/t028-e2e/**",
      "tests/t029-env-e2e/**",
    ],
    setupFiles: ["./tests/setup.ts"],
  },
});
