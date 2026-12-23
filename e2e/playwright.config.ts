import { defineConfig } from '@playwright/test';

/** Runs against a started stack (docker compose up). Use a demonstration database: the tests write to it. */
export const PUBLIC_URL = process.env.PUBLIC_URL ?? 'http://localhost:8080';
export const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:8081';
export const SESSION = 'test-results/session.json';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  workers: 3,
  reporter: [['list']],
  use: { locale: 'fr-FR', timezoneId: 'Africa/Tunis', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'sign-in', testMatch: 'sign-in.setup.ts' },
    { name: 'platform', testIgnore: 'sign-in.setup.ts', dependencies: ['sign-in'] },
  ],
});
