import type { JSX } from 'react';
import {
  Button,
  Card,
  CrosshairIcon,
  DisclosurePanel,
  DownloadIcon,
  LockIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  StatusBadge,
} from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import { getPersonaInfo } from '../state/prototype-state';
import type { CommentPrivacyMode, PrototypeStoreState } from '../state/prototype-store';

export interface ProfileTabProps {
  personaId: ActivePersonaId;
  feedbackCount: number;
  surveyCount: number;
  store: PrototypeStoreState;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onOpenSurvey: () => void;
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
  surveyCount,
  store,
  onUpdateStore,
  onOpenFeedback,
  onOpenSurvey,
  onResetDemo,
}: ProfileTabProps): JSX.Element {
  const personaInfo = getPersonaInfo(personaId);

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 5 : Profil">
      <div className="proto-page-head">
        <h1 className="proto-page-title">Profil &amp; Confidentialité</h1>
        <p className="proto-page-subtitle">
          Réglages de partage, export de vos données personnelles et contrôle sur votre
          participation à l’étude.
        </p>
      </div>

      <Card padding="md">
        <div className="proto-inline-between">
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
          <StatusBadge tone="neutral">{personaInfo.shortLabel}</StatusBadge>
        </div>
      </Card>

      <Card
        padding="md"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Confidentialité commentaires"
      >
        <div className="proto-inline-label">
          <LockIcon size={16} />
          <h2 className="proto-card-title">Confidentialité du Cercle</h2>
        </div>
        <p className="proto-card-text proto-mt-2">
          Choisissez si deux proches qui ne se connaissent pas peuvent lire leurs encouragements
          réciproques sous vos séances (profil non cliquable) ou si tout reste cloisonné.
        </p>
        <div
          className="proto-segment proto-mt-3"
          role="group"
          aria-label="Confidentialité du Cercle"
        >
          {(
            [
              ['salon_convivial', 'Salon convivial'],
              ['cloisonne', 'Commentaires cloisonnés'],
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
      </Card>

      <Card
        padding="md"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Droits RGPD et Retrait Étude"
      >
        <div className="proto-inline-between">
          <h2 className="proto-card-title">Données &amp; participation à l’étude</h2>
          <StatusBadge
            tone={store.studyOptIn ? 'success' : 'info'}
            icon={<ShieldCheckIcon size={14} />}
          >
            {store.studyOptIn ? 'Participation active' : 'Usage seul (hors étude)'}
          </StatusBadge>
        </div>
        <p className="proto-card-text proto-mt-2">
          Vous pouvez vous retirer du volet recherche à tout moment sans perdre votre accès à Myrte,
          ou télécharger vos données au format JSON.
        </p>
        <div className="proto-actions-row proto-mt-3">
          <Button
            variant={store.studyOptIn ? 'danger' : 'secondary'}
            size="sm"
            onClick={() => onUpdateStore({ ...store, studyOptIn: !store.studyOptIn })}
          >
            {store.studyOptIn ? 'Me retirer de l’étude' : 'Réactiver ma participation'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<DownloadIcon size={15} />}
            onClick={() => downloadPersonalExportJson(personaId, store)}
          >
            Exporter mes données (.json)
          </Button>
        </div>
      </Card>

      <DisclosurePanel title="E-mails & notifications sobres" icon={<LockIcon size={16} />}>
        <p>Myrte n’envoie aucun e-mail publicitaire ni relance de série manquée :</p>
        <ul className="proto-clean-list proto-mt-2">
          <li>1. Authentification et récupération de compte sécurisée</li>
          <li>2. Invitation au Cercle envoyée uniquement sur demande explicite</li>
          <li>3. Jalons J14 et J28 (exclusivement si vous participez à l’étude)</li>
          <li>4. Accusé de réception d’un signalement « Bug ou idée ? »</li>
        </ul>
      </DisclosurePanel>

      <Card
        padding="md"
        variant="subtle"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Signalements Bug ou idée"
      >
        <h2 className="proto-card-title">Pré-test &amp; retours</h2>
        <p className="proto-card-text">
          Pointez un élément à améliorer ou partagez votre avis sur l’application en 3 minutes.
        </p>
        <div className="proto-actions-row proto-mt-3">
          <Button
            variant="primary"
            size="sm"
            icon={<CrosshairIcon size={15} />}
            data-myrte-feedback-ui="true"
            onClick={() => onOpenFeedback('selecting')}
          >
            Signaler un bug ou une idée
          </Button>
          <Button
            variant="secondary"
            size="sm"
            data-myrte-feedback-ui="true"
            onClick={() => onOpenFeedback('history')}
          >
            Mes retours ({feedbackCount})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<MessageSquareIcon size={15} />}
            data-myrte-feedback-ui="true"
            onClick={onOpenSurvey}
          >
            Donner mon avis (3 min){surveyCount > 0 ? ` (${surveyCount})` : ''}
          </Button>
        </div>

        <div className="proto-post-footer">
          <span className="proto-history-meta">Données simulées dans ce navigateur</span>
          <Button
            variant="ghost"
            size="sm"
            icon={<RotateCcwIcon size={15} />}
            onClick={onResetDemo}
          >
            Réinitialiser la démo
          </Button>
        </div>
      </Card>
    </div>
  );
}
