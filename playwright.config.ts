import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  timeout: 60000,
  expect: { timeout: 10000 },
  use: {
    headless: true,
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: 'node-dev',
      testMatch: '**/*.spec.ts',
    },
    {
      name: 'workerd-e2e',
      testMatch: '**/e2e-playwright.spec.ts',
      grep: /Full Passenger Purchase/,
    },
  ],
  reporter: [['list']],
});
