import { defineConfig, devices } from '@playwright/test';

/** Maquette (apps/prototype) : aucun serveur Supabase, tout est local au navigateur. */
export default defineConfig({
  testDir: './tests/e2e-prototype',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5176', trace: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm --filter @myrte/prototype exec vite --host 127.0.0.1 --port 5176 --strictPort',
    url: 'http://127.0.0.1:5176',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
