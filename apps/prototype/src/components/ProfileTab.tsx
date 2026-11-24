import type { JSX } from 'react';
import { Button, Card, DisclosurePanel, DownloadIcon, LockIcon, RotateCcwIcon } from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import { getPersonaInfo } from '../state/prototype-state';
import type { CommentPrivacyMode, PrototypeStoreState } from '../state/prototype-store';

import { MemberAvatar } from './MemberAvatar';
import { downloadPersonalExportJson, PERSONA_FULL_NAME } from '../utils/personal-export';

export interface ProfileTabProps {
  personaId: ActivePersonaId;
  feedbackCount: number;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onResetDemo: () => void;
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
          <MemberAvatar memberId={personaId} name={PERSONA_FULL_NAME[personaId]} size="lg" />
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
            <p className="proto-history-meta">Salon convivial ou cloisonné entre non-amis.</p>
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
                ? 'Active · jalons J14 et J28 activés.'
                : 'Usage seul · bilan personnel complet.'}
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
            <p className="proto-history-meta">Portabilité RGPD (article 20).</p>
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
