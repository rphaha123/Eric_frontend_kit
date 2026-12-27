import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.e2e.ts",
  webServer: {
    command: "pnpm dev --host 127.0.0.1 --port 4217 --strictPort",
    url: "http://127.0.0.1:4217",
  },
  use: {
    channel: "chrome",
    baseURL: "http://127.0.0.1:4217",
    viewport: { width: 1366, height: 768 },
  },
});
