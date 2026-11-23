import type { JSX } from 'react';
import {
  Button,
  Card,
  CrosshairIcon,
  DownloadIcon,
  LockIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  StatusBadge,
} from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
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
  const personaDisplay =
    personaId === 'prisca' ? 'Prisca B.' : personaId === 'stephane' ? 'Stéphane G.' : 'Axel M.';

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 5 : Profil">
      <div className="proto-page-head">
        <h1 className="proto-page-title">Profil, Confidentialité &amp; RGPD</h1>
        <p className="proto-page-subtitle">
          Compte actif : {personaDisplay} · Réglages sociaux, sobriété des e-mails et retrait de
          l’étude en 1 clic.
        </p>
      </div>

      {/* Préférences commentaires §10.3 */}
      <Card
        padding="md"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Confidentialité commentaires"
      >
        <div className="proto-inline-label">
          <LockIcon size={16} />
          <h2 className="proto-card-title">Visibilité des commentaires sous mes posts (§10.3)</h2>
        </div>
        <p className="proto-card-text proto-mt-2">
          Choisissez si deux personnes qui ne se connaissent pas peuvent lire leurs encouragements
          réciproques sous vos séances (profil non-cliquable) ou si tout est cloisonné.
        </p>
        <div className="proto-chip-row proto-mt-3">
          {(
            [
              ['salon_convivial', 'Salon convivial (défaut, profils protégés)'],
              ['cloisonne', 'Commentaires cloisonnés entre non-amis'],
            ] as [CommentPrivacyMode, string][]
          ).map(([modeId, label]) => (
            <button
              key={modeId}
              type="button"
              className={`proto-chip ${store.commentPrivacy === modeId ? 'proto-chip--active' : ''}`.trim()}
              onClick={() => onUpdateStore({ ...store, commentPrivacy: modeId })}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* Consentement étude & Export JSON */}
      <Card
        padding="md"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Droits RGPD et Retrait Étude"
      >
        <div className="proto-inline-between">
          <StatusBadge
            tone={store.studyOptIn ? 'success' : 'info'}
            icon={<ShieldCheckIcon size={14} />}
          >
            {store.studyOptIn
              ? 'Volet Étude actif (study_opt_in = true)'
              : 'Hors Étude (study_opt_in = false)'}
          </StatusBadge>
        </div>
        <h2 className="proto-card-title proto-mt-2">Contrôle de vos données &amp; Export RGPD</h2>
        <p className="proto-card-text">
          Vous pouvez vous retirer de l’étude à tout moment sans perdre votre accès à Myrte ni vos
          séances, ou télécharger l’intégralité de vos données personnelles au format JSON.
        </p>
        <div className="proto-actions-row proto-mt-3">
          <Button
            variant={store.studyOptIn ? 'danger' : 'secondary'}
            size="sm"
            onClick={() => onUpdateStore({ ...store, studyOptIn: !store.studyOptIn })}
          >
            {store.studyOptIn
              ? 'Se retirer de l’étude (study_opt_in = false)'
              : 'Réactiver ma participation à l’étude'}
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

      {/* Sobriété des notifications & 4 e-mails transactionnels */}
      <Card padding="md" variant="subtle">
        <h2 className="proto-card-title">
          Notifications &amp; 4 E-mails sobres uniquement (§8.5 / §16.1)
        </h2>
        <ul className="proto-clean-list proto-mt-2">
          <li>1. Authentification sécurisée &amp; mot de passe oublié (Supabase Auth)</li>
          <li>2. Invitation au Cercle envoyée uniquement sur demande explicite</li>
          <li>3. Jalon d’étude J14 / J28 / Volet E (exclusivement si study_opt_in = true)</li>
          <li>4. Signalement « Bug ou idée ? » transmis à l’administrateur</li>
        </ul>
      </Card>

      {/* Module Bug ou idée ? & Reset démo */}
      <Card
        padding="md"
        variant="subtle"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Signalements Bug ou idée"
      >
        <StatusBadge tone="brand" icon={<CrosshairIcon size={14} />}>
          Retours pré-testeurs · Netlify Forms
        </StatusBadge>
        <h2 className="proto-card-title proto-mt-2">
          Module « Bug ou idée ? » &amp; Réinitialisation
        </h2>
        <p className="proto-card-text">
          Signalez un bug ou proposez une idée en pointant un élément, ou remettez à zéro les
          données simulées dans ce navigateur.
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
            Mes retours envoyés ({feedbackCount})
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
