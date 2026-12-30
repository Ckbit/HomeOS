import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 20000,
  use: { baseURL: "http://127.0.0.1:4173" },
  projects: [
    {
      name: "Chromium",
      use: {
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROMIUM },
      },
    },
    {
      name: "WebKit",
      use: {
        browserName: "webkit",
        launchOptions: { executablePath: process.env.WEBKIT },
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: "npm run preview -- --host 127.0.0.1",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});
