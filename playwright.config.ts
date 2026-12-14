import { defineConfig, type PlaywrightTestConfig } from '@playwright/test'

const isCI = !!process.env.CI
const TEST_URL = process.env.SMOKE_TEST_URL || 'http://127.0.0.1:5173'

const config: PlaywrightTestConfig = {
  testDir: './playwright',
  testMatch: /.*\.spec\.ts$/,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: 1,
  reporter: isCI ? 'blob' : 'html',
  use: {
    baseURL: TEST_URL,
    actionTimeout: 8_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'smoke',
      testMatch: /smoke\.spec\.ts/,
    },
  ],
}

export default config
