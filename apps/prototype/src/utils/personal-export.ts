import type { ActivePersonaId } from '../data/cercle-axel-seed';
import type { PrototypeStoreState } from '../state/prototype-store';

export const PERSONA_FULL_NAME: Record<ActivePersonaId, string> = {
  axel: 'Axel Momper',
  prisca: 'Prisca Meliere',
  stephane: 'Stéphane Santos',
};

export function downloadPersonalExportJson(
  personaId: ActivePersonaId,
  store: PrototypeStoreState,
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    rgpdRight: 'Article 20 RGPD - Portabilité des données personnelles',
    personaId,
    studyOptIn: store.studyOptIn,
    commentPrivacy: store.commentPrivacy,
    goals: store.goals.filter((g) => g.personaId === personaId),
    routineSlots: store.routineSlots.filter((r) => r.personaId === personaId),
    sessions: store.sessions.filter((s) => s.personaId === personaId),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `myrte-export-personnel-${personaId}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
