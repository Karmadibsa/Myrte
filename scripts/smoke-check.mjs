// Smoke check après déploiement : codes HTTP et en-têtes de sécurité attendus (voir netlify*.toml).
// Usage : node scripts/smoke-check.mjs https://<site> [--sw] [--app]
// --sw : le site publie /sw.js ; --app : site unique, contrôle aussi /app, /demo et /demo-app.
// Lecture seule : quelques requêtes GET sur le site indiqué. Ne contacte rien d'autre.
const [, , base, ...flags] = process.argv;
if (!base || !/^https?:\/\//.test(base)) {
  console.error('Usage : node scripts/smoke-check.mjs https://<site> [--sw] [--app]');
  process.exit(2);
}
const origin = base.replace(/\/+$/, '');
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ' : ' + detail : ''}`);
};

const home = await fetch(origin + '/', { redirect: 'manual' });
const h = (name) => home.headers.get(name) ?? '';
check('GET / répond 200', home.status === 200, String(home.status));
check('CSP définie', /default-src 'self'/.test(h('content-security-policy')));
check('CSP sans script inline', !/script-src[^;]*unsafe-inline/.test(h('content-security-policy')));
// La maquette affiche sa propre démo dans un cadre : « self » suffit, jamais un autre site.
check('frame-ancestors fermé', /frame-ancestors '(none|self)'/.test(h('content-security-policy')));
check('HSTS', /max-age=\d{7,}/.test(h('strict-transport-security')));
check('nosniff', h('x-content-type-options') === 'nosniff');
check('X-Frame-Options fermé', /^(DENY|SAMEORIGIN)$/.test(h('x-frame-options')));
check('Referrer-Policy no-referrer', h('referrer-policy') === 'no-referrer');
check('noindex', /noindex/.test(h('x-robots-tag')));
check('index.html non mis en cache', /no-cache|no-store|max-age=0/.test(h('cache-control')));

const robots = await fetch(origin + '/robots.txt');
const robotsText = await robots.text();
check(
  'robots.txt interdit l’exploration',
  robots.status === 200 && /Disallow:\s*\/\s*$/m.test(robotsText),
);

if (flags.includes('--sw')) {
  const sw = await fetch(origin + '/sw.js');
  check(
    'sw.js en no-cache',
    sw.status === 200 && /no-cache|no-store|max-age=0/.test(sw.headers.get('cache-control') ?? ''),
  );
}
if (flags.includes('--app')) {
  // L'adresse des fichiers chargés prouve que la bonne page d'entrée est servie.
  const page = async (path) => {
    const r = await fetch(origin + path, { redirect: 'manual' });
    return { status: r.status, html: await r.text() };
  };
  for (const [path, assets] of [
    ['/app/', '/app/assets/'],
    ['/app/semaine', '/app/assets/'],
    ['/demo', '/assets/'],
    ['/demo-app/semaine', '/demo-app/assets/'],
  ]) {
    const { status, html } = await page(path);
    check(
      `${path} sert la bonne page`,
      status === 200 && html.includes(`"${assets}`),
      String(status),
    );
  }
}
console.log(failed === 0 ? '\nSMOKE_CHECK_PASS' : `\nSMOKE_CHECK_FAIL (${failed})`);
process.exit(failed === 0 ? 0 : 1);
