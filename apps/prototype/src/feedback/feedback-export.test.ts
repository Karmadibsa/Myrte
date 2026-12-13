import { describe, expect, it } from 'vitest';
import {
  buildFeedbackZipBlob,
  buildZipArchiveBytes,
  formatFeedbackMarkdown,
} from './feedback-export';
import type { SubmittedFeedbackRecord } from './feedback-types';

const SAMPLE_RECORD: SubmittedFeedbackRecord = {
  id: 'fb-test-1',
  createdAt: '2026-12-04T15:00:00.000Z',
  deliveryStatus: 'local-file',
  feedback_type: 'bug',
  title: 'Bouton Plan B <script>alert(1)</script>',
  description: 'Le libellé est trop long sur mobile',
  details: 'Testé sur 390x844',
  severity: 'Gênant',
  tester_name: 'Prisca',
  target_screen: "Onglet 1 : Aujourd'hui",
  target_type: 'bouton',
  target_label: 'Plan B',
  target_breadcrumb: "Onglet 1 : Aujourd'hui → Bouton « Plan B »",
  target_rect: '320×44 px',
  viewport_mode: 'Mobile 390x844',
  theme: 'light',
  persona: 'axel',
  diagnostics: {
    errors: [],
    networkFailures: [],
    userBreadcrumbs: ['Clic « Valider »'],
  },
  app_version: 'prototype-v2.0',
};

describe('feedback-export', () => {
  it('escapes HTML tags and renders Doc 08 Markdown structure', () => {
    const md = formatFeedbackMarkdown(SAMPLE_RECORD);
    expect(md).toContain('### [BUG] Bouton Plan B &lt;script&gt;alert(1)&lt;/script&gt;');
    expect(md).not.toContain('<script>');
    expect(md).toContain('`fb-test-1`');
    expect(md).toContain('Clic « Valider »');
  });

  it('builds a valid PKZIP archive containing retours.md and retours.json', async () => {
    const encoder = new TextEncoder();
    const rawZip = buildZipArchiveBytes([
      { name: 'hello.txt', data: encoder.encode('Bonjour Myrte') },
    ]);
    expect(rawZip[0]).toBe(0x50); // 'P'
    expect(rawZip[1]).toBe(0x4b); // 'K'
    expect(rawZip[2]).toBe(0x03);
    expect(rawZip[3]).toBe(0x04);

    const blob = buildFeedbackZipBlob([SAMPLE_RECORD]);
    const buf = new Uint8Array(await blob.arrayBuffer());
    const text = new TextDecoder().decode(buf);
    expect(text).toContain('retours.md');
    expect(text).toContain('retours.json');
    expect(text).toContain('### [BUG] Bouton Plan B');
  });
});
