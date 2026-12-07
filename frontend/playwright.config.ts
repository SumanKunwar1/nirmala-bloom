import { defineConfig, devices } from "@playwright/test";

/**
 * The suite runs against its own throw-away stack (see e2e/stack.mjs):
 * a private MongoDB + API on :5099 and a production build served on :8099 that
 * talks to it (production build in dist-e2e/). Your normal dev servers (:8080 / :5000) and the live
 * database are never touched.
 *
 *   npm run test:e2e          # everything
 *   npm run test:e2e -- admin # just the admin-panel specs
 */
const WEB_PORT = 8099;
const API_PORT = 5099;
const BASE_URL = `http://localhost:${WEB_PORT}`;
const ADMIN_STATE = "e2e/.auth/admin.json";

export default defineConfig({
  testDir: "./e2e",
  // Admin specs change shared data (home sections, contact details…), so
  // run one test at a time for deterministic results.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : [["list"], ["html", { open: "never" }]],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "public",
      testMatch: /smoke\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "public-mobile",
      testMatch: /smoke\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "admin",
      testMatch: /admin-.*\.spec\.ts/,
      testIgnore: /admin-mobile\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: ADMIN_STATE },
    },
    {
      name: "admin-mobile",
      testMatch: /admin-mobile\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Pixel 7"], storageState: ADMIN_STATE },
    },
  ],
  webServer: [
    {
      command: "node e2e/stack.mjs",
      url: `http://localhost:${API_PORT}/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      // A real production build, served statically — what visitors get.
      command: `npx vite build --outDir dist-e2e --emptyOutDir && npx vite preview --outDir dist-e2e --port ${WEB_PORT} --strictPort`,
      url: BASE_URL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { VITE_API_URL: `http://localhost:${API_PORT}/api/v1` },
    },
  ],
});
