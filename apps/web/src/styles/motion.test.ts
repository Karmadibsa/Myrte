import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const src = join(import.meta.dirname, '..');
const kit = join(src, '../../../packages/ui/src/kit');

function files(dir: string, ext: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith(ext))
    .map((name) => join(dir, name));
}

/** Règles de docs/da/motion.md, pour que les écrans ajoutés plus tard bougent comme les autres. */
describe('Motion Design System', () => {
  it('aucune durée en dur dans une transition ou une animation', () => {
    const found = [...files(src, '.css'), ...files(kit, '.css')].flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/(?:transition|animation)(?:-duration)?:[^;]+;/g)]
        .map(([rule]) => rule)
        // « Réduire les animations » et la rotation continue du bouton occupé ne sont pas des durées d'interface.
        .filter((rule) => !/0\.01ms|infinite/.test(rule))
        // Un délai (« 4s » avant qu'un message s'efface) suit le jeton de durée.
        .map((rule) => rule.replace(/var\(--m-ease-[a-z]+\) [\d.]+m?s/g, ''))
        .filter((rule) => /(?<![\w-])\d*\.?\d+m?s\b/.test(rule))
        .map((rule) => `${relative(src, file)} : ${rule}`),
    );
    expect(found).toEqual([]);
  });

  it('les liens passent par app/Link, qui garde la continuité entre écrans', () => {
    const found = files(src, '.tsx')
      .filter((file) => !file.endsWith(join('app', 'Link.tsx')))
      .filter((file) =>
        /import \{[^}]*(?<![\w])Link\b[^}]*\} from 'react-router'/.test(readFileSync(file, 'utf8')),
      )
      .map((file) => relative(src, file));
    expect(found).toEqual([]);
  });
});
