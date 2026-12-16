import type { ActivePersonaId } from '../data/cercle-axel-seed';
import { getPersonaStudy, type PrototypeStoreState } from '../state/prototype-store';

export const PERSONA_FULL_NAME: Record<ActivePersonaId, string> = {
  axel: 'Axel Momper',
  prisca: 'Prisca Meliere',
  stephane: 'Stéphane Santos',
  new_user: 'Nouveau membre',
};

function triggerDownloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadPersonalExportJson(
  personaId: ActivePersonaId,
  store: PrototypeStoreState,
): void {
  const personaStudy = getPersonaStudy(store, personaId);
  const payload = {
    exportedAt: new Date().toISOString(),
    rgpdRight: 'Article 20 RGPD - Portabilité des données personnelles',
    personaId,
    profile: store.profileOverrides[personaId],
    studyOptIn: personaStudy.optIn,
    studyStatus: personaStudy.status,
    studyWithdrawalRecord: personaStudy.withdrawalRecord ?? null,
    commentPrivacy: store.commentPrivacy,
    privacyDefaults: store.privacyDefaults,
    notificationPrefs: store.notificationPrefs,
    emailPrefs: store.emailPrefs,
    closeFriendIds: store.closeFriendIds,
    blockedMemberIds: store.blockedMemberIds,
    goals: store.goals.filter((g) => g.personaId === personaId),
    routineSlots: store.routineSlots.filter((r) => r.personaId === personaId),
    sessions: store.sessions.filter((s) => s.personaId === personaId),
    bodyMetrics: store.bodyMetrics[personaId],
    questionnaires: store.questionnaires,
    weeklyReviews: store.weeklyReviews[personaId] ?? [],
    feedPosts: store.feedPosts.filter((p) => p.authorId === personaId),
  };
  triggerDownloadBlob(
    `myrte-export-personnel-${personaId}.json`,
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }),
  );
}

function csvEscapeCell(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  if (/[;"\n\r,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSessionsCsvString(
  personaId: ActivePersonaId,
  store: PrototypeStoreState,
): string {
  const rows = store.sessions.filter((s) => s.personaId === personaId);
  const headers = [
    'Semaine',
    'Jour',
    'Sport',
    'Titre',
    'Statut',
    'Plan B utilisé',
    'Durée (min)',
    'Distance (km)',
    'D+ (m)',
    'Feeling (-5..+5)',
    'Contexte social',
    'Obstacle',
  ];
  const lines = [
    headers.join(';'),
    ...rows.map((s) =>
      [
        `S${s.weekIndex}`,
        s.dayLabel,
        s.sportLabel,
        s.title,
        s.status,
        s.usedPlanB ? 'Oui' : 'Non',
        s.actualMinutes,
        s.actualKm,
        s.actualElevationM,
        s.feelingScale ?? '',
        s.socialContext,
        s.obstacle,
      ]
        .map(csvEscapeCell)
        .join(';'),
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadPersonalExportCsv(
  personaId: ActivePersonaId,
  store: PrototypeStoreState,
): void {
  triggerDownloadBlob(
    `myrte-seances-${personaId}.csv`,
    new Blob([buildSessionsCsvString(personaId, store)], {
      type: 'text/csv;charset=utf-8',
    }),
  );
}
