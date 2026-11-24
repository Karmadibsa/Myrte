import type { JSX } from 'react';
import { Button, Card, DisclosurePanel, DownloadIcon, LockIcon, RotateCcwIcon } from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import { getPersonaInfo } from '../state/prototype-state';
import type { CommentPrivacyMode, PrototypeStoreState } from '../state/prototype-store';

export interface ProfileTabProps {
  personaId: ActivePersonaId;
  feedbackCount: number;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onResetDemo: () => void;
}

const PERSONA_INITIALS: Record<ActivePersonaId, string> = {
  axel: 'AM',
  prisca: 'PB',
  stephane: 'SG',
};

const PERSONA_FULL_NAME: Record<ActivePersonaId, string> = {
  axel: 'Axel Martin',
  prisca: 'Prisca Bernard',
  stephane: 'Stéphane Gérard',
};

function downloadPersonalExportJson(personaId: ActivePersonaId, store: PrototypeStoreState): void {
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

export function ProfileTab({
  personaId,
  feedbackCount,
  store,
  onUpdateStore,
  onOpenFeedback,
  onResetDemo,
}: ProfileTabProps): JSX.Element {
  const personaInfo = getPersonaInfo(personaId);

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 5 : Profil">
      <div className="proto-page-head">
        <h1 className="proto-page-title">Profil</h1>
      </div>

      <Card padding="md">
        <div className="proto-inline-label">
          <span className="proto-avatar proto-avatar--lg proto-avatar--violet" aria-hidden="true">
            {PERSONA_INITIALS[personaId]}
          </span>
          <div>
            <strong style={{ fontSize: 'var(--text-title)' }}>
              {PERSONA_FULL_NAME[personaId]}
            </strong>
            <div className="proto-history-meta">
              {personaInfo.rhythmSummary} · {personaInfo.locationLabel}
            </div>
          </div>
        </div>
      </Card>

      <Card padding="md" className="proto-settings-card">
        <div
          className="proto-settings-row"
          data-myrte-screen="Onglet 5 : Profil"
          data-myrte-type="card"
          data-myrte-label="Confidentialité commentaires"
        >
          <div className="proto-settings-row__info">
            <strong>Confidentialité du Cercle</strong>
            <p className="proto-history-meta">
              Salon convivial ou commentaires cloisonnés entre non-amis.
            </p>
          </div>
          <div className="proto-segment" role="group" aria-label="Confidentialité du Cercle">
            {(
              [
                ['salon_convivial', 'Salon convivial'],
                ['cloisonne', 'Cloisonné'],
              ] as [CommentPrivacyMode, string][]
            ).map(([modeId, label]) => (
              <button
                key={modeId}
                type="button"
                className={`proto-segment__btn ${store.commentPrivacy === modeId ? 'proto-segment__btn--active' : ''}`.trim()}
                aria-pressed={store.commentPrivacy === modeId}
                onClick={() => onUpdateStore({ ...store, commentPrivacy: modeId })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          className="proto-settings-row"
          data-myrte-screen="Onglet 5 : Profil"
          data-myrte-type="card"
          data-myrte-label="Droits RGPD et Retrait Étude"
        >
          <div className="proto-settings-row__info">
            <strong>Participation à l’étude</strong>
            <p className="proto-history-meta">
              {store.studyOptIn
                ? 'Active · questionnaires J14 et J28 activés sans bloquer l’application.'
                : 'Usage seul · vos séances et votre Bilan restent complets.'}
            </p>
          </div>
          <Button
            variant={store.studyOptIn ? 'danger' : 'secondary'}
            size="sm"
            onClick={() => onUpdateStore({ ...store, studyOptIn: !store.studyOptIn })}
          >
            {store.studyOptIn ? 'Me retirer' : 'Réactiver'}
          </Button>
        </div>

        <div className="proto-settings-row">
          <div className="proto-settings-row__info">
            <strong>Export personnel (.json)</strong>
            <p className="proto-history-meta">
              Télécharger vos objectifs, créneaux et séances (article 20 RGPD).
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<DownloadIcon size={15} />}
            onClick={() => downloadPersonalExportJson(personaId, store)}
          >
            Exporter (.json)
          </Button>
        </div>

        <div className="proto-settings-row proto-settings-row--disclosure">
          <DisclosurePanel title="E-mails & notifications sobres" icon={<LockIcon size={15} />}>
            <p>Aucun e-mail publicitaire ni relance de série manquée :</p>
            <ul className="proto-clean-list proto-mt-2">
              <li>1. Authentification et récupération de compte</li>
              <li>2. Invitation au Cercle uniquement sur demande</li>
              <li>3. Jalons J14 et J28 (si participation active)</li>
              <li>4. Accusé d’un signalement « Bug ou idée ? »</li>
            </ul>
          </DisclosurePanel>
        </div>
      </Card>

      <div
        className="proto-quiet-row"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Signalements Bug ou idée"
      >
        <Button
          variant="ghost"
          size="sm"
          data-myrte-feedback-ui="true"
          onClick={() => onOpenFeedback('history')}
        >
          Mes retours ({feedbackCount})
        </Button>
        <Button variant="ghost" size="sm" icon={<RotateCcwIcon size={15} />} onClick={onResetDemo}>
          Réinitialiser la démo
        </Button>
      </div>
    </div>
  );
}
