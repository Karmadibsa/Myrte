import { expect, test, type Page } from '@playwright/test';

async function installWaitingWorkerStub(page: Page) {
  await page.addInitScript(() => {
    const messages: unknown[] = [];
    const listeners = new Map<string, Set<EventListener>>();

    const waiting = {
      postMessage(message: unknown) {
        messages.push(message);
      },
    };

    const registration = {
      waiting,
      installing: null,
      addEventListener() {},
      removeEventListener() {},
    };

    const serviceWorker = {
      controller: {},
      ready: Promise.resolve(registration),
      addEventListener(type: string, listener: EventListener) {
        const current = listeners.get(type) ?? new Set<EventListener>();
        current.add(listener);
        listeners.set(type, current);
      },
      removeEventListener(type: string, listener: EventListener) {
        listeners.get(type)?.delete(listener);
      },
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: serviceWorker,
    });

    Object.defineProperty(window, '__MYRTE_E2E_SW_MESSAGES__', {
      configurable: true,
      value: messages,
    });
  });
}

async function postedMessages(page: Page) {
  return page.evaluate(() => (
    window as typeof window & { __MYRTE_E2E_SW_MESSAGES__?: unknown[] }
  ).__MYRTE_E2E_SW_MESSAGES__ ?? []);
}

test.describe('PWA update prompt', () => {
  test('never activates a waiting worker automatically while the user is typing', async ({ page }) => {
    await installWaitingWorkerStub(page);
    await page.goto('/connexion');

    const prompt = page.getByRole('complementary', { name: 'Mise à jour de Myrte' });
    await expect(prompt).toBeVisible();
    await expect(prompt).toContainText(
      'Rien ne sera rechargé automatiquement pendant votre saisie.',
    );

    const email = page.getByLabel('Adresse e-mail');
    await email.fill('saisie-en-cours@myrte.local');

    await expect.poll(() => postedMessages(page)).toEqual([]);
    await expect(email).toHaveValue('saisie-en-cours@myrte.local');

    await prompt.getByRole('button', { name: 'Plus tard' }).click();
    await expect(prompt).toHaveCount(0);
    await expect(postedMessages(page)).resolves.toEqual([]);
    await expect(email).toHaveValue('saisie-en-cours@myrte.local');
  });

  test('asks the waiting worker to activate only after explicit consent', async ({ page }) => {
    await installWaitingWorkerStub(page);
    await page.goto('/connexion');

    const prompt = page.getByRole('complementary', { name: 'Mise à jour de Myrte' });
    await expect(prompt).toBeVisible();
    await expect(postedMessages(page)).resolves.toEqual([]);

    await prompt.getByRole('button', { name: 'Installer la mise à jour maintenant' }).click();

    await expect.poll(() => postedMessages(page)).toEqual([
      { type: 'SKIP_WAITING' },
    ]);
  });
});
