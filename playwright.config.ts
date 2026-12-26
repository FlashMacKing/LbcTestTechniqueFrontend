import { defineConfig, devices } from '@playwright/test'
import { APP_PORT, APP_WITHOUT_API_PORT, APP_URL, MOCK_API_PORT, MOCK_API_URL } from './e2e/servers'

// Needs a production build: run `npm run build` first
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  // The tests share one mock API, reset before each of them
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: APP_URL,
    locale: 'fr-FR',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'computer', use: devices['Desktop Chrome'] },
    // The engine of Safari
    { name: 'phone', use: devices['iPhone 13'] },
  ],
  webServer: [
    {
      command: 'node e2e/mockApi.js',
      env: { PORT: String(MOCK_API_PORT) },
      port: MOCK_API_PORT,
    },
    {
      command: `npx --no-install next start -p ${APP_PORT}`,
      env: { API_URL: MOCK_API_URL },
      port: APP_PORT,
    },
    {
      // Nothing listens on port 9: this app behaves as if the API had crashed
      command: `npx --no-install next start -p ${APP_WITHOUT_API_PORT}`,
      env: { API_URL: 'http://localhost:9' },
      port: APP_WITHOUT_API_PORT,
    },
  ],
})
