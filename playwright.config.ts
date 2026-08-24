import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir:     "./tests/e2e",
  timeout:     30_000,
  retries:     process.env.CI ? 2 : 0,
  workers:     process.env.CI ? 4 : 2,
  reporter:    process.env.CI ? "github" : "list",

  use: {
    baseURL:           process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace:             "on-first-retry",
    screenshot:        "only-on-failure",
    video:             "retain-on-failure",
    actionTimeout:     8_000,
    navigationTimeout: 15_000,
  },

  projects: [
    {
      name:   "Chromium",
      use:    { ...devices["Desktop Chrome"] },
    },
    {
      name:   "Mobile Safari",
      use:    { ...devices["iPhone 14"] },
      testMatch: ["**/landing.spec.ts", "**/discovery.spec.ts"],
    },
  ],

  // Omit the key entirely on CI (where a server is already running) rather than
  // setting it to undefined, which exactOptionalPropertyTypes rejects.
  ...(process.env.CI ? {} : {
    webServer: {
      command: "npm run dev",
      url:     "http://localhost:3000",
      reuseExistingServer: true,
      timeout: 30_000,
    },
  }),
});
