/* Site unique en local : vitrine « / », maquette « /demo », vraie app « /app ».
   Lance l'app (5173, base /app/) et la maquette (5175) qui relaie /app vers l'app.
   Usage : node scripts/dev-site.mjs [--host]      Adresse à ouvrir : http://localhost:5175/ */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const extra = process.argv.includes('--host') ? ['--host'] : [];
const showLogin = process.env.VITE_SHOW_LOGIN ?? 'true';

const run = (cwd, args, env) =>
  spawn(process.execPath, [viteBin, ...args], {
    cwd: path.join(root, cwd),
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });

const web = run('apps/web', ['--port', '5173', '--strictPort', ...extra], {
  MYRTE_BASE: '/app/',
  MYRTE_QUICK_FEEDBACK: 'true',
});
const site = run('apps/prototype', ['--port', '5175', '--strictPort', '--bypass-lock', ...extra], {
  VITE_UNIFIED_SITE: 'true',
  VITE_SHOW_LOGIN: showLogin,
});

const stop = () => {
  web.kill();
  site.kill();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
web.on('exit', (code) => code && (console.error("L'app s'est arrêtée."), stop()));
site.on('exit', (code) => (stop(), process.exit(code ?? 0)));
