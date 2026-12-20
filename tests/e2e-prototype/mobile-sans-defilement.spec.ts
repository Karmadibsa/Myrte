import { expect, test, type Page } from '@playwright/test';

/* Règle du 20/12/2026 : sur téléphone, on ne défile pas là où on agit. Chaque vue doit tenir
   aux 5 tailles, sauf les listes marquées « data-defile » qui défilent dans leur propre bloc.
   SHOTS=dossier enregistre aussi les captures. */
const SIZES = [
  [360, 640],
  [375, 667],
  [360, 740],
  [390, 844],
  [430, 932],
] as const;
const TABS = ['Aujourd’hui', 'Cercle', 'Objectifs', 'Bilan', 'Profil'];

async function open(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { get: () => true });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/demo?fresh=1');
  await page.getByRole('button', { name: 'Explorer la démo' }).first().click();
  await page.addStyleTag({ content: '#myrte-qf-root{display:none!important}' });
}

/** Ce qui dépasse : la page elle-même, et les blocs coupés ou écrasés. */
const overflows = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    /* data-defile : liste qui peut défiler dans son bloc. data-defile="ajuste" : vue d'action,
       qui doit tenir à partir de 700 px de haut. */
    const main = document.getElementById('main')!;
    const out: string[] = [];
    const page = main.scrollHeight - main.clientHeight;
    if (page > 4) out.push(`page : ${page}px`);
    if (main.scrollWidth - main.clientWidth > 4) out.push('page : défilement horizontal');
    if (window.innerHeight >= 700)
      for (const e of main.querySelectorAll<HTMLElement>('[data-defile=ajuste]')) {
        const extra = e.scrollHeight - e.clientHeight;
        if (e.clientHeight && extra > 4) out.push(`vue d’action ${e.className} : ${extra}px`);
      }
    for (const e of main.querySelectorAll<HTMLElement>('*')) {
      const style = getComputedStyle(e);
      if (!e.clientHeight || style.display === 'inline') continue;
      if (e.closest('svg, [aria-hidden=true], [data-defile], [data-clamp], .sr, .sr-only'))
        continue;
      if (style.overflowY === 'visible') continue;
      if (e.scrollHeight > e.clientHeight + 4)
        out.push(
          `bloc ${e.tagName.toLowerCase()}.${e.className} : ${e.scrollHeight - e.clientHeight}px`,
        );
    }
    return out;
  });

for (const [width, height] of SIZES) {
  test(`aucun débordement en ${width}×${height}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await open(page);
    const faults: string[] = [];
    for (const tab of TABS) {
      await page.locator('.navbar button', { hasText: tab }).click();
      const views = page.locator('main [role=tablist] [role=tab]');
      const count = await views.count();
      for (let i = 0; i < Math.max(1, count); i++) {
        if (count) await views.nth(i).click();
        await page.waitForTimeout(250);
        const view = count ? (await views.nth(i).innerText()).trim() : '';
        for (const f of await overflows(page)) faults.push(`${tab} ${view} → ${f}`);
        if (process.env.SHOTS)
          await page.screenshot({
            path: `${process.env.SHOTS}/${width}x${height}-${TABS.indexOf(tab)}-${i}.png`,
          });
      }
    }
    await context.close();
    expect(faults).toEqual([]);
  });
}
