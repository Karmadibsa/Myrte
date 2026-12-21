// Lighthouse sur les deux pages publiques d'arrivée (issue #91), profil téléphone par défaut.
// Usage : node scripts/audit-lighthouse.mjs <dossier dist> [passages]
// Sert le dossier compressé en gzip avec repli sur index.html, comme l'hébergeur, puis garde la médiane.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import process from 'node:process';
import { createGzip } from 'node:zlib';
import { chromium } from '@playwright/test';

const PAGES = ['/connexion', '/bienvenue'];
/** Notes stables d'un passage à l'autre : bloquantes. */
const MINIMUM = { accessibility: 100, 'best-practices': 95 };
/** La vitesse varie avec la machine de CI : bloquant seulement en cas de forte chute. */
const PERFORMANCE = { bloquant: 70, vise: 90 };

const dist = resolve(process.argv[2] ?? '');
const passages = Number(process.argv[3] ?? 3);
if (!process.argv[2] || !existsSync(join(dist, 'index.html')) || !(passages >= 1)) {
  console.error('Usage : node scripts/audit-lighthouse.mjs <dist> [passages]');
  process.exit(2);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  let file = join(dist, path);
  if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile())
    file = join(dist, 'index.html');
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  const zip = /text|svg|manifest/.test(type);
  res.writeHead(200, {
    'Content-Type': type,
    'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000' : 'no-cache',
    ...(zip ? { 'Content-Encoding': 'gzip' } : {}),
  });
  const stream = createReadStream(file);
  (zip ? stream.pipe(createGzip()) : stream).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const sortie = resolve('reports/qualite/lighthouse');
mkdirSync(sortie, { recursive: true });

function lighthouse(url, fichier) {
  return new Promise((ok, ko) => {
    const child = spawn(
      process.execPath,
      [
        resolve('node_modules/lighthouse/cli/index.js'),
        url,
        '--quiet',
        '--output=json',
        '--output=html',
        `--output-path=${fichier}`,
        '--only-categories=performance,accessibility,best-practices',
        '--no-enable-error-reporting',
        '--chrome-flags=--headless=new --no-sandbox',
      ],
      { stdio: 'inherit', env: { ...process.env, CHROME_PATH: chromium.executablePath() } },
    );
    child.on('error', ko);
    child.on('exit', (code) => (code === 0 ? ok() : ko(new Error(`lighthouse : code ${code}`))));
  });
}

const mediane = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const echecs = [];
for (const page of PAGES) {
  const notes = { performance: [], accessibility: [], 'best-practices': [] };
  const lcp = [];
  for (let i = 1; i <= passages; i++) {
    const fichier = join(sortie, `${page.slice(1)}-${i}`);
    await lighthouse(base + page, fichier);
    const r = JSON.parse(readFileSync(`${fichier}.report.json`, 'utf8'));
    for (const k of Object.keys(notes)) notes[k].push(Math.round(r.categories[k].score * 100));
    lcp.push(r.audits['largest-contentful-paint'].numericValue / 1000);
  }
  const perf = mediane(notes.performance);
  console.log(
    `${page} : performance ${perf} (${notes.performance.join(', ')}), accessibilité ${mediane(notes.accessibility)}, bonnes pratiques ${mediane(notes['best-practices'])}, contenu principal en ${mediane(lcp).toFixed(1)} s`,
  );
  for (const [k, min] of Object.entries(MINIMUM))
    if (mediane(notes[k]) < min) echecs.push(`${page} : ${k} ${mediane(notes[k])} < ${min}`);
  if (perf < PERFORMANCE.bloquant)
    echecs.push(`${page} : performance ${perf} < ${PERFORMANCE.bloquant}`);
  else if (perf < PERFORMANCE.vise)
    console.log(`::warning::${page} : performance ${perf}, objectif ${PERFORMANCE.vise}`);
}
server.close();
if (echecs.length) {
  console.error(echecs.join('\n'));
  process.exit(1);
}
