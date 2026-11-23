import { useEffect, useId, useState, type JSX } from 'react';
import {
  Button,
  Card,
  CheckCircleIcon,
  DownloadIcon,
  MessageSquareIcon,
  SendIcon,
  ShieldCheckIcon,
  StatusBadge,
  XIcon,
} from '@myrte/ui';
import { FEEDBACK_APP_VERSION, loadTesterName, saveTesterName } from './feedback-types';
import {
  BETA_INTEREST_OPTIONS,
  DEVICE_USED_OPTIONS,
  DISCLOSURE_USEFUL_OPTIONS,
  SANKEY_READABILITY_OPTIONS,
  SOCIAL_PREFERENCE_OPTIONS,
  SURVEY_FORM_NAME,
  TESTER_CIRCLE_OPTIONS,
  buildSurveyNetlifyFields,
  createEmptySurveyDraft,
  encodeSurveyNetlifyBody,
  exportSurveyHistoryJson,
  type BetaInterestId,
  type DeviceUsedId,
  type DisclosureUsefulId,
  type SankeyReadabilityId,
  type SubmittedSurveyRecord,
  type SurveyDraft,
  type TesterCircleId,
} from './survey-types';

export interface PrototypeSurveyModalProps {
  open: boolean;
  defaultDevice: DeviceUsedId;
  history: readonly SubmittedSurveyRecord[];
  onClose: () => void;
  onRecordSubmitted: (record: SubmittedSurveyRecord) => void;
}

function isLocalHostname(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '';
}

function triggerJsonDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function PrototypeSurveyModal({
  open,
  defaultDevice,
  history,
  onClose,
  onRecordSubmitted,
}: PrototypeSurveyModalProps): JSX.Element | null {
  const [draft, setDraft] = useState<SurveyDraft>(() =>
    createEmptySurveyDraft(loadTesterName(), defaultDevice),
  );
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<SubmittedSurveyRecord | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const nameInputId = useId();
  const keepInputId = useId();
  const simplifyInputId = useId();
  const commentInputId = useId();

  useEffect(() => {
    if (!open) return;
    const remembered = loadTesterName();
    setDraft((prev) => ({
      ...prev,
      testerName: remembered || prev.testerName,
      deviceUsed: defaultDevice,
    }));
    setLastSubmitted(null);
    setValidationError(null);
  }, [open, defaultDevice]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const toggleSocialPref = (id: string): void => {
    setDraft((prev) => {
      const exists = prev.socialPreferences.includes(id);
      return {
        ...prev,
        socialPreferences: exists
          ? prev.socialPreferences.filter((item) => item !== id)
          : [...prev.socialPreferences, id],
      };
    });
  };

  const handleSubmit = async (): Promise<void> => {
    if (submitting) return;
    if (
      draft.mustKeepP0.trim().length === 0 &&
      draft.toSimplifyP1.trim().length === 0 &&
      draft.freeComment.trim().length === 0
    ) {
      setValidationError(
        'Ajoutez au moins un mot dans une des zones libres (à garder, à simplifier ou commentaire) pour aider l’équipe à prioriser.',
      );
      return;
    }

    setValidationError(null);
    setSubmitting(true);

    const fields = buildSurveyNetlifyFields(draft, FEEDBACK_APP_VERSION);
    const body = encodeSurveyNetlifyBody(fields);
    let deliveryStatus: 'netlify' | 'local-only' = 'local-only';

    if (!isLocalHostname()) {
      try {
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        });
        if (response.ok) {
          deliveryStatus = 'netlify';
        }
      } catch {
        deliveryStatus = 'local-only';
      }
    }

    const record: SubmittedSurveyRecord = {
      id: `srv-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      deliveryStatus,
      tester_name: fields.tester_name ?? '',
      tester_circle: fields.tester_circle ?? '',
      device_used: fields.device_used ?? '',
      clarity_score: fields.clarity_score ?? '4',
      plan_b_score: fields.plan_b_score ?? '4',
      sankey_readability: fields.sankey_readability ?? '',
      disclosure_useful: fields.disclosure_useful ?? '',
      social_preferences: fields.social_preferences ?? '',
      must_keep_p0: fields.must_keep_p0 ?? '',
      to_simplify_p1: fields.to_simplify_p1 ?? '',
      beta_interest: fields.beta_interest ?? '',
      free_comment: fields.free_comment ?? '',
      app_version: fields.app_version ?? FEEDBACK_APP_VERSION,
    };

    onRecordSubmitted(record);
    setLastSubmitted(record);
    setSubmitting(false);
    setDraft(createEmptySurveyDraft(loadTesterName(), defaultDevice));
  };

  return (
    <div className="proto-modal-backdrop" data-myrte-feedback-ui="true">
      <button
        type="button"
        className="proto-modal-scrim"
        tabIndex={-1}
        aria-label="Fermer le questionnaire d’avis"
        onClick={onClose}
      />
      <Card
        padding="lg"
        variant="default"
        className="proto-modal-card proto-modal-card--wide"
        as="section"
        aria-label="Questionnaire guidé pré-testeurs"
      >
        <div role="dialog" aria-modal="true" aria-labelledby="survey-dialog-title">
          <div className="proto-modal-header">
            <div className="proto-inline-label">
              <MessageSquareIcon size={18} />
              <h2 id="survey-dialog-title" className="proto-modal-title">
                {lastSubmitted ? 'Merci pour votre avis !' : 'Donner mon avis (3 min)'}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<XIcon size={16} />}
              aria-label="Fermer le questionnaire"
              onClick={onClose}
            >
              Fermer
            </Button>
          </div>

          {lastSubmitted ? (
            <div className="proto-modal-body">
              <Card padding="md" variant="highlight">
                <div className="proto-inline-label">
                  <CheckCircleIcon size={20} />
                  <strong>
                    {lastSubmitted.deliveryStatus === 'netlify'
                      ? 'Avis transmis avec succès via Netlify Forms.'
                      : 'Avis enregistré localement dans ce navigateur (mode aperçu local).'}
                  </strong>
                </div>
                <p className="proto-card-text proto-mt-2">
                  {lastSubmitted.deliveryStatus === 'netlify'
                    ? `Votre questionnaire a bien été envoyé dans le tableau ${SURVEY_FORM_NAME} pour préparer la V2.`
                    : `En aperçu local (localhost), Netlify Forms n’est pas actif : votre avis est sauvegardé dans ce navigateur (${history.length} au total) et exportable en JSON ci-dessous.`}
                </p>
              </Card>

              <div className="proto-modal-footer proto-modal-footer--wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<DownloadIcon size={15} />}
                  onClick={() =>
                    triggerJsonDownload(
                      'myrte-prototype-avis.json',
                      exportSurveyHistoryJson(history),
                    )
                  }
                >
                  Exporter mes avis ({history.length})
                </Button>
                <Button variant="primary" onClick={onClose}>
                  Retour au prototype
                </Button>
              </div>
            </div>
          ) : (
            <div className="proto-modal-body">
              <div className="proto-privacy-box">
                <div className="proto-inline-label">
                  <ShieldCheckIcon size={16} />
                  <strong>8 questions rapides pour prioriser la vraie application (Janvier)</strong>
                </div>
                <p className="proto-card-text">
                  Aucun compte ni mot de passe requis. Vos réponses servent uniquement à ajuster
                  l’ergonomie avant le lancement bêta.
                </p>
              </div>

              {/* Q1 : Prénom, cercle & appareil */}
              <div className="proto-survey-grid">
                <div className="proto-field">
                  <label htmlFor={nameInputId} className="proto-field__label">
                    1a. Prénom ou surnom (facultatif)
                  </label>
                  <input
                    id={nameInputId}
                    type="text"
                    className="proto-input"
                    maxLength={60}
                    placeholder="Ex. : Prisca, William, Thomas… (laisser vide = anonyme)"
                    value={draft.testerName}
                    onChange={(e) => {
                      const val = e.target.value;
                      saveTesterName(val);
                      setDraft((prev) => ({ ...prev, testerName: val }));
                    }}
                  />
                </div>

                <div className="proto-field">
                  <span className="proto-field__label">1b. Vous testez plutôt sur :</span>
                  <div className="proto-chip-row">
                    {DEVICE_USED_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`proto-chip ${draft.deviceUsed === opt.id ? 'proto-chip--active' : ''}`.trim()}
                        aria-pressed={draft.deviceUsed === opt.id}
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, deviceUsed: opt.id as DeviceUsedId }))
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="proto-field">
                <span className="proto-field__label">1c. Votre lien avec le projet :</span>
                <div className="proto-chip-row">
                  {TESTER_CIRCLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`proto-chip ${draft.testerCircle === opt.id ? 'proto-chip--active' : ''}`.trim()}
                      aria-pressed={draft.testerCircle === opt.id}
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, testerCircle: opt.id as TesterCircleId }))
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q2 : Clarté 3s */}
              <div className="proto-field">
                <span className="proto-field__label">
                  2. En ouvrant l’onglet « Aujourd’hui », comprend-on en 3 secondes quoi faire ? (1
                  = confus, 5 = évident)
                </span>
                <div className="proto-survey-scale" role="group" aria-label="Note de clarté">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      type="button"
                      className={`proto-chip ${draft.clarityScore === score ? 'proto-chip--active' : ''}`.trim()}
                      aria-pressed={draft.clarityScore === score}
                      onClick={() => setDraft((prev) => ({ ...prev, clarityScore: score }))}
                    >
                      {score} / 5
                    </button>
                  ))}
                </div>
              </div>

              {/* Q3 : Plan B */}
              <div className="proto-field">
                <span className="proto-field__label">
                  3. Le bouton « Activer mon plan de secours » vous semble-t-il utile les soirs
                  chargés ? (1 = inutile, 5 = indispensable)
                </span>
                <div className="proto-survey-scale" role="group" aria-label="Note Plan de secours">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      type="button"
                      className={`proto-chip ${draft.planBScore === score ? 'proto-chip--active' : ''}`.trim()}
                      aria-pressed={draft.planBScore === score}
                      onClick={() => setDraft((prev) => ({ ...prev, planBScore: score }))}
                    >
                      {score} / 5
                    </button>
                  ))}
                </div>
              </div>

              {/* Q4 : Sankey */}
              <div className="proto-field">
                <span className="proto-field__label">
                  4. Dans « Bilan », le diagramme de flux (Prévues → Validées / Plan B / Adaptées /
                  Repos) vous paraît-il lisible ?
                </span>
                <div className="proto-chip-row">
                  {SANKEY_READABILITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`proto-chip ${draft.sankeyReadability === opt.id ? 'proto-chip--active' : ''}`.trim()}
                      aria-pressed={draft.sankeyReadability === opt.id}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          sankeyReadability: opt.id as SankeyReadabilityId,
                        }))
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q5 : Divulgation progressive */}
              <div className="proto-field">
                <span className="proto-field__label">
                  5. Les tiroirs repliés et fiches « Comprendre » (divulgation progressive) :
                </span>
                <div className="proto-chip-row">
                  {DISCLOSURE_USEFUL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`proto-chip ${draft.disclosureUseful === opt.id ? 'proto-chip--active' : ''}`.trim()}
                      aria-pressed={draft.disclosureUseful === opt.id}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          disclosureUseful: opt.id as DisclosureUsefulId,
                        }))
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Q6 : Préférences sociales */}
              <div className="proto-field">
                <span className="proto-field__label">
                  6. Dans l’onglet « Cercle », qu’est-ce qui vous motive le plus sans vous mettre la
                  pression ? (choix multiples)
                </span>
                <div className="proto-chip-row">
                  {SOCIAL_PREFERENCE_OPTIONS.map((opt) => {
                    const active = draft.socialPreferences.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`proto-chip ${active ? 'proto-chip--active' : ''}`.trim()}
                        aria-pressed={active}
                        onClick={() => toggleSocialPref(opt.id)}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Q7 : P0 à garder / P1 à simplifier */}
              <div className="proto-survey-grid">
                <div className="proto-field">
                  <label htmlFor={keepInputId} className="proto-field__label">
                    7a. À garder absolument (votre coup de cœur)
                  </label>
                  <textarea
                    id={keepInputId}
                    rows={2}
                    className="proto-textarea"
                    placeholder="Ex. : Le Plan B en 1 clic, la vue simple du jour, le bouton Coup de mou..."
                    value={draft.mustKeepP0}
                    onChange={(e) => {
                      setValidationError(null);
                      setDraft((prev) => ({ ...prev, mustKeepP0: e.target.value }));
                    }}
                  />
                </div>
                <div className="proto-field">
                  <label htmlFor={simplifyInputId} className="proto-field__label">
                    7b. Ce qui vous a semblé confus ou à simplifier
                  </label>
                  <textarea
                    id={simplifyInputId}
                    rows={2}
                    className="proto-textarea"
                    placeholder="Ex. : Trop d’options dans…, intitulé pas assez clair sur…"
                    value={draft.toSimplifyP1}
                    onChange={(e) => {
                      setValidationError(null);
                      setDraft((prev) => ({ ...prev, toSimplifyP1: e.target.value }));
                    }}
                  />
                </div>
              </div>

              {/* Q8 : Bêta J0 & commentaire libre */}
              <div className="proto-field">
                <span className="proto-field__label">
                  8a. Seriez-vous partant pour tester la vraie version connectée (suivi réel sur 4
                  semaines) ?
                </span>
                <div className="proto-chip-row">
                  {BETA_INTEREST_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`proto-chip ${draft.betaInterest === opt.id ? 'proto-chip--active' : ''}`.trim()}
                      aria-pressed={draft.betaInterest === opt.id}
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, betaInterest: opt.id as BetaInterestId }))
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="proto-field">
                <label htmlFor={commentInputId} className="proto-field__label">
                  8b. Autre remarque ou idée libre
                </label>
                <textarea
                  id={commentInputId}
                  rows={2}
                  className="proto-textarea"
                  placeholder="Tout retour est précieux (ergonomie mobile, wording, sport manquant...)"
                  value={draft.freeComment}
                  onChange={(e) => {
                    setValidationError(null);
                    setDraft((prev) => ({ ...prev, freeComment: e.target.value }));
                  }}
                />
              </div>

              {validationError ? (
                <div className="proto-inline-error" role="alert">
                  {validationError}
                </div>
              ) : null}

              <div className="proto-modal-footer proto-modal-footer--wrap">
                <StatusBadge tone="neutral">
                  {history.length > 0
                    ? `${history.length} avis déjà enregistrés sur ce navigateur`
                    : 'Formulaire anonyme si prénom vide'}
                </StatusBadge>
                <div className="proto-actions-row">
                  <Button variant="ghost" onClick={onClose}>
                    Annuler
                  </Button>
                  <Button
                    variant="primary"
                    icon={<SendIcon size={16} />}
                    disabled={submitting}
                    onClick={() => void handleSubmit()}
                  >
                    {submitting ? 'Envoi en cours...' : 'Envoyer mon avis'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
