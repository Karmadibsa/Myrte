import type { JSX } from 'react';
import {
  BellIcon,
  Button,
  Card,
  CheckCircleIcon,
  DisclosurePanel,
  DownloadIcon,
  LockIcon,
  PaletteIcon,
  RotateCcwIcon,
} from '@myrte/ui';
import type { FeedbackWidgetMode } from '../feedback/feedback-types';
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import {
  ACCENT_THEME_OPTIONS,
  getPersonaInfo,
  type CoachToneId,
  type UiCustomizationPrefs,
  type UiDensityId,
} from '../state/prototype-state';
import type {
  CommentPrivacyMode,
  PrototypeStoreState,
  QuietHoursWindow,
} from '../state/prototype-store';
import { downloadPersonalExportJson, PERSONA_FULL_NAME } from '../utils/personal-export';
import { MemberAvatar } from './MemberAvatar';

export interface ProfileTabProps {
  personaId: ActivePersonaId;
  feedbackCount: number;
  store: PrototypeStoreState;
  uiCustomization: UiCustomizationPrefs;
  onChangeUiCustomization: (next: UiCustomizationPrefs) => void;
  onUpdateStore: (next: PrototypeStoreState) => void;
  onOpenFeedback: (mode: FeedbackWidgetMode) => void;
  onResetDemo: () => void;
}

const COACH_TONE_OPTIONS: readonly { id: CoachToneId; label: string; sample: string }[] = [
  {
    id: 'apaisant',
    label: 'Apaisant',
    sample: 'Soirée chargée ? Un Plan B de 20 min préserve votre élan sans forcer.',
  },
  {
    id: 'encourageant',
    label: 'Encourageant',
    sample: 'Déjà deux séances tenues : 20 minutes ce soir gardent le rythme intact !',
  },
  {
    id: 'factuel',
    label: 'Factuel',
    sample: 'Créneau initial 45 min. Plan B prêt : 20 min EF. Aucun impact sur le repos choisi.',
  },
];

export function ProfileTab({
  personaId,
  feedbackCount,
  store,
  uiCustomization,
  onChangeUiCustomization,
  onUpdateStore,
  onOpenFeedback,
  onResetDemo,
}: ProfileTabProps): JSX.Element {
  const personaInfo = getPersonaInfo(personaId);
  const notifPrefs = store.notificationPrefs;
  const activeToneSample =
    COACH_TONE_OPTIONS.find((item) => item.id === uiCustomization.coachTone)?.sample ??
    COACH_TONE_OPTIONS[0]!.sample;

  return (
    <div className="proto-stack" data-myrte-screen="Onglet 5 : Profil">
      <div className="proto-page-head">
        <h1 className="proto-page-title">Profil &amp; réglages</h1>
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

      {/* Personalization */}
      <Card
        padding="md"
        className="proto-settings-card"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Personnalisation apparence et ton"
      >
        <div className="proto-settings-head">
          <PaletteIcon size={17} />
          <h2 className="proto-card-title">Personnalisation</h2>
        </div>

        <div className="proto-settings-row proto-settings-row--col">
          <div className="proto-settings-row__info">
            <strong>Teinte d’accentuation</strong>
            <p className="proto-history-meta">
              Quatre nuances botaniques et minérales sobres, lisibles en mode clair comme sombre.
            </p>
          </div>
          <div className="proto-accent-grid" role="group" aria-label="Choisir une nuance visuelle">
            {ACCENT_THEME_OPTIONS.map((option) => {
              const active = uiCustomization.accentTheme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  className={`proto-accent-tile ${active ? 'proto-accent-tile--active' : ''}`.trim()}
                  onClick={() =>
                    onChangeUiCustomization({ ...uiCustomization, accentTheme: option.id })
                  }
                >
                  <span
                    className="proto-accent-tile__swatch"
                    style={{ background: option.swatchHex }}
                    aria-hidden="true"
                  />
                  <span className="proto-accent-tile__label">{option.label}</span>
                  {active ? (
                    <CheckCircleIcon size={14} className="proto-accent-tile__check" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="proto-settings-row">
          <div className="proto-settings-row__info">
            <strong>Densité d’affichage</strong>
            <p className="proto-history-meta">
              Aérée par défaut ou resserrée pour tout voir d’un coup.
            </p>
          </div>
          <div className="proto-segment" role="group" aria-label="Densité de l’interface">
            {(
              [
                ['comfortable', 'Confortable'],
                ['compact', 'Compact'],
              ] as [UiDensityId, string][]
            ).map(([densityId, label]) => (
              <button
                key={densityId}
                type="button"
                className={`proto-segment__btn ${uiCustomization.uiDensity === densityId ? 'proto-segment__btn--active' : ''}`.trim()}
                aria-pressed={uiCustomization.uiDensity === densityId}
                onClick={() =>
                  onChangeUiCustomization({ ...uiCustomization, uiDensity: densityId })
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="proto-settings-row">
          <div className="proto-settings-row__info">
            <strong>Ton des messages</strong>
            <p className="proto-history-meta">
              Adapte la formulation des notifications et conseils.
            </p>
          </div>
          <div className="proto-segment" role="group" aria-label="Ton des messages">
            {COACH_TONE_OPTIONS.map((tone) => (
              <button
                key={tone.id}
                type="button"
                className={`proto-segment__btn ${uiCustomization.coachTone === tone.id ? 'proto-segment__btn--active' : ''}`.trim()}
                aria-pressed={uiCustomization.coachTone === tone.id}
                onClick={() => onChangeUiCustomization({ ...uiCustomization, coachTone: tone.id })}
              >
                {tone.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Sober Notifications */}
      <Card
        padding="md"
        className="proto-settings-card"
        data-myrte-screen="Onglet 5 : Profil"
        data-myrte-type="card"
        data-myrte-label="Réglages notifications sobres"
      >
        <div className="proto-settings-head">
          <BellIcon size={17} />
          <h2 className="proto-card-title">Notifications sobres &amp; heures calmes</h2>
        </div>

        <div className="proto-settings-row">
          <div className="proto-settings-row__info">
            <strong>Coup de mou d’un ami proche</strong>
            <p className="proto-history-meta">
              Seuls vos proches marqués en favoris déclenchent cette alerte.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notifPrefs.sosCloseFriends}
            aria-label="Notification coup de mou d'un ami proche"
            className="proto-switch-btn"
            onClick={() =>
              onUpdateStore({
                ...store,
                notificationPrefs: {
                  ...notifPrefs,
                  sosCloseFriends: !notifPrefs.sosCloseFriends,
                },
              })
            }
          >
            <span
              className={`proto-switch ${notifPrefs.sosCloseFriends ? 'proto-switch--on' : ''}`.trim()}
            >
              <span className="proto-switch__thumb" />
            </span>
          </button>
        </div>

        <div className="proto-settings-row">
          <div className="proto-settings-row__info">
            <strong>Point calme du dimanche</strong>
            <p className="proto-history-meta">
              Une seule notification hebdomadaire pour ajuster votre semaine suivante.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notifPrefs.sundayWrapUp}
            aria-label="Notification point calme du dimanche"
            className="proto-switch-btn"
            onClick={() =>
              onUpdateStore({
                ...store,
                notificationPrefs: { ...notifPrefs, sundayWrapUp: !notifPrefs.sundayWrapUp },
              })
            }
          >
            <span
              className={`proto-switch ${notifPrefs.sundayWrapUp ? 'proto-switch--on' : ''}`.trim()}
            >
              <span className="proto-switch__thumb" />
            </span>
          </button>
        </div>

        <div className="proto-settings-row">
          <div className="proto-settings-row__info">
            <strong>Rappel discret avec Plan B</strong>
            <p className="proto-history-meta">Proposé uniquement avant vos créneaux choisis.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notifPrefs.gentleSlotReminder}
            aria-label="Rappel discret avant un créneau"
            className="proto-switch-btn"
            onClick={() =>
              onUpdateStore({
                ...store,
                notificationPrefs: {
                  ...notifPrefs,
                  gentleSlotReminder: !notifPrefs.gentleSlotReminder,
                },
              })
            }
          >
            <span
              className={`proto-switch ${notifPrefs.gentleSlotReminder ? 'proto-switch--on' : ''}`.trim()}
            >
              <span className="proto-switch__thumb" />
            </span>
          </button>
        </div>

        <div className="proto-settings-row">
          <div className="proto-settings-row__info">
            <strong>Heures silencieuses</strong>
            <p className="proto-history-meta">Aucune alerte poussée pendant cette plage.</p>
          </div>
          <select
            aria-label="Plage d'heures silencieuses"
            className="proto-input"
            style={{ width: 'auto', minWidth: '170px' }}
            value={notifPrefs.quietHours}
            onChange={(e) =>
              onUpdateStore({
                ...store,
                notificationPrefs: {
                  ...notifPrefs,
                  quietHours: e.target.value as QuietHoursWindow,
                },
              })
            }
          >
            <option value="21:30 - 07:30">21h30 – 07h30</option>
            <option value="22:00 - 08:00">22h00 – 08h00</option>
            <option value="off">Désactivées</option>
          </select>
        </div>

        <div className="proto-notif-preview proto-mt-2" role="status" aria-live="polite">
          <div className="proto-notif-preview__head">
            <BellIcon size={14} />
            <span>Aperçu selon votre ton ({uiCustomization.coachTone})</span>
          </div>
          <p className="proto-notif-preview__body">{activeToneSample}</p>
        </div>
      </Card>

      {/* Privacy & RGPD */}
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
                ? 'Active · questionnaires de suivi inclus.'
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
            <p className="proto-history-meta">Téléchargez une copie complète de vos données.</p>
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
          <DisclosurePanel
            title="E-mails envoyés par Myrte (zéro publicité)"
            icon={<LockIcon size={15} />}
          >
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
