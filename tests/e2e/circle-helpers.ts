import type { Page } from '@playwright/test';

/** Ouvre le volet repliable « Ajouter un ami » du Cercle s'il est fermé. */
export async function openAddFriend(page: Page) {
  const details = page.locator('details.circle-add');
  // Sans ami, le volet s'ouvre par « Inviter un proche ».
  const invite = page.getByRole('button', { name: 'Inviter un proche' });
  await details.or(invite).filter({ visible: true }).first().waitFor();
  if (await invite.isVisible()) await invite.click();
  if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open))) {
    await details.locator('summary').click();
  }
}
