import { defineConfig } from "@playwright/test";
import "dotenv/config";
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";
export default defineConfig({
  testDir: "./tests/e2e", fullyParallel: false, retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: process.env.PLAYWRIGHT_EXTERNAL_SERVER ? undefined : {
    command: "npm run dev", url: baseURL, reuseExistingServer: !process.env.CI, timeout: 120_000
  }
});
