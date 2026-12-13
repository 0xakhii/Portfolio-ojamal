import { defineConfig, devices } from "@playwright/test";

// Browsers: desktop Chromium + Firefox, and mobile Chromium (Pixel 7 emulation).
// Assumes the site is served at "/" (build without a GitHub Pages base path), on port 4173.
export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  timeout: 60_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173", trace: "on-first-retry" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        launchOptions: {
          headless: !process.env.CI,
          firefoxUserPrefs: {
            "webgl.disabled": false,
            "webgl.force-enabled": true,
          },
        },
      },
    },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command:
      "npm run demos:sync && npm run build && npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173/demos",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
