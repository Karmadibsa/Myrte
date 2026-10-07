import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

Object.assign(process.env, loadEnv('test', process.cwd(), ''));

export default defineConfig({
  testDir: './tests/e2e-admin',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'html',
  use: { baseURL: 'http://127.0.0.1:5174', trace: 'on-first-retry' },
  projects: [{ name: 'chromium-admin', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm --filter @myrte/admin dev --host 127.0.0.1',
    url: 'http://127.0.0.1:5174',
    reuseExistingServer: !process.env.CI,
  },
});
