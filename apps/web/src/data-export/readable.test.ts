import { describe, expect, it } from 'vitest';
import { buildReadableExport } from './readable';

describe('buildReadableExport', () => {
  it('échappe le contenu et reste lisible', () => {
    const html = buildReadableExport({
      generated_at: '2026-12-19T10:00:00Z',
      export_version: 'x',
      profile: { display_name: '<script>alert(1)</script>', sessions: [] },
    });
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('display name');
    expect(html).toContain('aucun');
  });
});
