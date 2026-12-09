import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

const workers = process.env.WORKERS ? Number(process.env.WORKERS) : env.isCI ? 2 : 4;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: env.isCI,
  // Retries are off locally so flakiness is visible. On CI a single retry is allowed purely to
  // collect a trace (trace: 'on-first-retry'); a test that needs the retry is reported as "flaky".
  retries: env.isCI ? 1 : 0,
  // Shared public demo site: keep concurrency modest instead of hammering it.
  workers,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // On CI the `github` reporter also writes failures as annotations on the run page, so they are
  // readable without downloading the HTML report artifact.
  reporter: env.isCI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: env.uiBaseUrl,
    testIdAttribute: 'data-test',
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'api',
      testMatch: 'api/**/*.spec.ts',
      // API tests never open a browser; they run once, not once per browser.
    },
    {
      name: 'ui-chromium',
      testMatch: ['ui/**/*.spec.ts', 'hybrid/**/*.spec.ts'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'ui-firefox',
      testMatch: ['ui/**/*.spec.ts', 'hybrid/**/*.spec.ts'],
      use: { ...devices['Desktop Firefox'] },
    },
  ],
});
