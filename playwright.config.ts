import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:4173/MUTTS-Crawl/',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --strictPort --bypass-lock',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 3000 },
    url: 'http://127.0.0.1:4173/MUTTS-Crawl/',
  },
})
