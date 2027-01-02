import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests in ./e2e. Run with `npx playwright test`; it starts the site itself unless one is already running
 * (in CI, the finished build).
 * E2E_BASE_URL tests a site running elsewhere. E2E_CHROMIUM uses an already installed Chromium.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const launchOptions = process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : {};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: { baseURL, launchOptions, trace: "on-first-retry" },
  projects: [
    { name: "computer", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 5"] } },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : { command: process.env.CI ? "npm start" : "npm run dev", url: baseURL, reuseExistingServer: !process.env.CI },
});
