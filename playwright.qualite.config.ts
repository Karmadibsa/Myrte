import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

Object.assign(process.env, loadEnv('test', process.cwd(), ''));

/** Qualité de l'interface (docs/development/QUALITE-INTERFACE.md) : tous les écrans, en lecture seule,
 *  sur la vraie version de production. Les tests n'écrivent rien : ils tournent donc en parallèle. */
export default defineConfig({
  testDir: './tests/qualite',
  // Hors de test-results : les autres séries Playwright vident ce dossier au démarrage.
  outputDir: './reports/qualite/echecs',
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['html', { outputFolder: 'playwright-report/qualite', open: 'never' }]]
    : 'list',
  use: { baseURL: 'http://127.0.0.1:5177', trace: 'off', ...devices['Desktop Chrome'] },
  projects: [
    { name: 'connexion', testMatch: /connexion\.setup\.ts/ },
    { name: 'ecrans', testMatch: /.*\.spec\.ts/, dependencies: ['connexion'] },
  ],
  webServer: {
    command:
      'pnpm --filter @myrte/web exec vite build --outDir node_modules/.qualite --emptyOutDir && pnpm --filter @myrte/web exec vite preview --outDir node_modules/.qualite --host 127.0.0.1 --port 5177 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:5177',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
