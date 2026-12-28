import { defineConfig, devices } from '@playwright/test'
import { APP_PORT, APP_URL, APP_WITHOUT_API_PORT, MOCK_API_PORT, MOCK_API_URL, UNUSED_URL } from './e2e/servers'

// Empty, so that the settings of .env.local are ignored: the tests must never write in the real Supabase
const withoutSupabase = { SUPABASE_URL: '', SUPABASE_SECRET_KEY: '' }

// Needs a production build: run `npm run build` first
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  // The tests share one mock API, reset before each of them
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  // The second try only records a trace: a test that passes one time in two is a failure
  retries: process.env.CI ? 1 : 0,
  failOnFlakyTests: Boolean(process.env.CI),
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
      env: { API_URL: MOCK_API_URL, ...withoutSupabase },
      port: APP_PORT,
    },
    {
      // This app behaves as if the API had crashed
      command: `npx --no-install next start -p ${APP_WITHOUT_API_PORT}`,
      env: { API_URL: UNUSED_URL, ...withoutSupabase },
      port: APP_WITHOUT_API_PORT,
    },
  ],
})
