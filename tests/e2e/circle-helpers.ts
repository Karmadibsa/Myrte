import type { Page } from '@playwright/test';

/** Ouvre le volet repliable « Ajouter un ami » du Cercle s'il est fermé. */
export async function openAddFriend(page: Page) {
  const details = page.locator('details.circle-add');
  await details.waitFor();
  if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open))) {
    await details.locator('summary').click();
  }
}
