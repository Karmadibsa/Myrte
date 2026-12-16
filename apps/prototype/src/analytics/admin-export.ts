/* Export CSV pseudonymisé de la cohorte (vue chercheur). */
import type { AdminParticipantRow } from './bilan-metrics';
import { classifyH1Participant } from './bilan-metrics';

function escapeCsvCell(value: string | number | boolean | null): string {
  const str = value === null ? '' : String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Construit un export CSV pseudonymisé prêt pour analyse tableur (BOM UTF-8 + séparateur `;`).
 * N'inclut aucune donnée personnelle ni note libre.
 */
export function buildAdminCohortCsv(rows: readonly AdminParticipantRow[]): string {
  const header = [
    'ID',
    'Jalon',
    'A_initial_pct',
    'A_actif_pct',
    'D_adapt_pct',
    'M_adapt_min',
    'Obstacles',
    'Ajustements_traces',
    'C1_charge',
    'C2a_planB',
    'D1_global',
    'D2_positif',
    'D3_ajuste',
    'J14',
    'J28',
    'Volet_E',
    'Classification_H1',
  ].join(';');

  const lines = rows.map((row) =>
    [
      row.studyId,
      row.stageReached,
      row.aInitialPct,
      row.aActifPct,
      row.dAdaptPct,
      row.mAdaptMinutes,
      row.obstaclesCount,
      row.adjustmentsTracedCount,
      row.c1Score,
      row.c2aScore,
      row.d1Score,
      row.d2Positive ? 'oui' : 'non',
      row.d3Adjusted ? 'oui' : 'non',
      row.hasJ14 ? 'oui' : 'non',
      row.hasJ28 ? 'oui' : 'non',
      row.voletETriggered ? 'oui' : 'non',
      classifyH1Participant(row),
    ]
      .map(escapeCsvCell)
      .join(';'),
  );

  return `\uFEFF${[header, ...lines].join('\r\n')}`;
}
