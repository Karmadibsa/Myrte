import { describe, expect, it } from 'vitest';
import { createInitialSessions } from '../data/cercle-axel-seed';
import { buildSankey, sankeyStory } from './sankey-model';

const axel = createInitialSessions().filter((s) => s.personaId === 'axel');

describe('buildSankey', () => {
  const layout = buildSankey(axel, { width: 600, height: 320 });

  it('conserve le nombre de séances à chaque colonne', () => {
    const sumCol = (c: number): number =>
      layout.nodes.filter((n) => n.col === c).reduce((n, x) => n + x.value, 0);
    expect(sumCol(0)).toBe(layout.total);
    expect(sumCol(1)).toBe(layout.total);
    expect(sumCol(2)).toBe(layout.total);
  });

  it('place les séances spontanées au-dessus des prévues', () => {
    const spont = layout.nodes.find((n) => n.id === 'spont');
    const planned = layout.nodes.find((n) => n.id === 'planned');
    if (spont && planned) expect(spont.y1).toBeLessThanOrEqual(planned.y0);
  });

  it('ne crée aucun croisement entre les rubans sortant de la colonne 1', () => {
    const fromCol0 = layout.links.filter((l) => l.source === 'spont' || l.source === 'planned');
    const start = (p: string): number => Number(p.split(' ')[1]);
    const end = (p: string): number => Number(p.trim().split(' ').at(-1));
    for (const a of fromCol0)
      for (const b of fromCol0) {
        if (a === b) continue;
        if (start(a.path) < start(b.path))
          expect(end(a.path)).toBeLessThanOrEqual(end(b.path) + 0.01);
      }
  });

  it('raconte le mois en une phrase sans jargon', () => {
    expect(sankeyStory(axel)).toMatch(/imprévu/);
  });

  it('renvoie un schéma vide sans séance résolue', () => {
    expect(buildSankey([], { width: 600, height: 300 }).nodes).toHaveLength(0);
  });
});
