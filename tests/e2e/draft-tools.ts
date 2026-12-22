import type { Page } from '@playwright/test';

/** Ouvre « Mon brouillon », replié par défaut au bas des formulaires. */
export async function openDraftTools(page: Page) {
  const tools = page.locator('details.ak-draft');
  if (!(await tools.evaluate((node) => (node as HTMLDetailsElement).open)))
    await tools.locator('summary').click();
}
