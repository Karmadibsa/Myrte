/* Construit le site unique dans dist-site/ :
     /      vitrine + version testeurs   (apps/prototype)
     /demo  maquette complète            (apps/prototype, même page)
     /app   vraie app                    (apps/web, base /app/)
   Réglages : VITE_SHOW_LOGIN=true pour afficher « Connexion » sur la vitrine.
   Ne publie rien : la mise en ligne se fait à part, sur feu vert. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist-site');

const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
function build(filter, env) {
  const r = spawnSync(pnpm, ['--filter', filter, 'build'], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, ...env },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

build('@myrte/prototype', { VITE_UNIFIED_SITE: 'true' });
build('@myrte/web', { MYRTE_BASE: '/app/' });

rmSync(out, { recursive: true, force: true });
cpSync(path.join(root, 'apps/prototype/dist'), out, { recursive: true });
mkdirSync(path.join(out, 'app'), { recursive: true });
cpSync(path.join(root, 'apps/web/dist'), path.join(out, 'app'), { recursive: true });
console.log(`Site unique prêt : ${out}`);
