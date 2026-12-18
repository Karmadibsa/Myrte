// EcoIndex local (formule publique cnumr/GreenIT-Analysis) : DOM, requêtes, poids transféré.
// Usage : node scripts/audit-ecoindex.mjs http://localhost:4101/ [autre-url ...]
// Prérequis : servir le dossier dist (par ex. `pnpm --filter @myrte/prototype exec vite preview`).
import { chromium } from '@playwright/test';

const qd = [
  0, 47, 75, 159, 233, 298, 358, 417, 476, 537, 603, 674, 753, 843, 949, 1076, 1237, 1459, 1801,
  2479, 594601,
];
const qr = [
  0, 2, 15, 25, 34, 42, 49, 56, 63, 70, 78, 86, 95, 105, 117, 130, 147, 170, 205, 281, 3920,
];
const qs = [
  0, 1.37, 144.7, 319.53, 479.46, 631.97, 783.38, 937.91, 1098.62, 1265.47, 1448.32, 1648.27,
  1876.08, 2142.06, 2465.37, 2866.31, 3401.59, 4155.73, 5400.08, 8037.54, 223212.26,
];
const quantile = (t, v) => {
  for (let i = 1; i < t.length; i++)
    if (v < t[i]) return i - 1 + (v - t[i - 1]) / (t[i] - t[i - 1]);
  return t.length - 1;
};
const grade = (s) =>
  s > 80 ? 'A' : s > 70 ? 'B' : s > 55 ? 'C' : s > 40 ? 'D' : s > 25 ? 'E' : s > 10 ? 'F' : 'G';

const urls = process.argv.slice(2);
if (urls.length === 0) {
  console.error('Usage : node scripts/audit-ecoindex.mjs <url> [url ...]');
  process.exit(1);
}
const browser = await chromium.launch();
for (const url of urls) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  let requests = 0;
  let bytes = 0;
  cdp.on('Network.requestWillBeSent', () => requests++);
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const dom = await page.evaluate(() => document.querySelectorAll('*').length);
  const kb = bytes / 1024;
  const score =
    100 - (5 * (3 * quantile(qd, dom) + 2 * quantile(qr, requests) + quantile(qs, kb))) / 6;
  console.log(
    `${url}  DOM ${dom}  requêtes ${requests}  ${kb.toFixed(0)} Ko  EcoIndex ${score.toFixed(1)} (${grade(score)})  GES ${(2 + (2 * (50 - score)) / 100).toFixed(2)} gCO2e`,
  );
  await context.close();
}
await browser.close();
