import { useEffect, useId, useRef, useState, type JSX, type ReactNode } from 'react';
import {
  ArrowRightIcon,
  Button,
  Card,
  CheckCircleIcon,
  CheckSquareIcon,
  ChevronDownIcon,
  DownloadIcon,
  HeartIcon,
  MapPinIcon,
  MessageSquareIcon,
  MonitorIcon,
  SendIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  SparklesIcon,
  TargetIcon,
  UsersIcon,
  XIcon,
} from '@myrte/ui';
import { FEEDBACK_APP_VERSION, loadTesterName, saveTesterName } from './feedback-types';
import {
  BETA_INTEREST_OPTIONS,
  CLARITY_SCORE_LABELS,
  DEVICE_USED_OPTIONS,
  DISCLOSURE_USEFUL_OPTIONS,
  PLAN_B_SCORE_LABELS,
  SANKEY_READABILITY_OPTIONS,
  SOCIAL_PREFERENCE_OPTIONS,
  SURVEY_FORM_NAME,
  SURVEY_STEPS,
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

function renderSocialPreferenceIcon(id: string): ReactNode {
  switch (id) {
    case 'sos_coup_de_mou':
      return <HeartIcon size={18} />;
    case 'cercle_proche':
      return <UsersIcon size={18} />;
    case 'defis_persos':
      return <TargetIcon size={18} />;
    case 'defi_cooperatif':
      return <SparklesIcon size={18} />;
    case 'sorties_locales':
      return <MapPinIcon size={18} />;
    case 'bingo_collectif':
      return <CheckSquareIcon size={18} />;
    default:
      return <SparklesIcon size={18} />;
  }
}

function renderDeviceIcon(id: DeviceUsedId): ReactNode {
  switch (id) {
    case 'smartphone':
      return <SmartphoneIcon size={16} />;
    case 'desktop':
      return <MonitorIcon size={16} />;
    case 'both':
      return <SparklesIcon size={16} />;
  }
}

async function submitSurveyDraft(draft: SurveyDraft): Promise<SubmittedSurveyRecord> {
  const fields = buildSurveyNetlifyFields(draft, FEEDBACK_APP_VERSION);
  const body = encodeSurveyNetlifyBody(fields);
  const record: SubmittedSurveyRecord = {
    id: `srv-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    deliveryStatus: 'local-only',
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

  if (isLocalHostname()) {
    try {
      const localRes = await fetch('/__local-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'survey', record }),
      });
      if (localRes.ok) {
        return { ...record, deliveryStatus: 'local-file' };
      }
    } catch {
      // Static local preview fallback
    }
    return record;
  }

  try {
    const response = await fetch('/__forms.html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (response.ok) {
      return { ...record, deliveryStatus: 'netlify' };
    }
  } catch {
    // Offline fallback
  }

  return record;
}

export function PrototypeSurveyModal({
  open,
  defaultDevice,
  history,
  onClose,
  onRecordSubmitted,
}: PrototypeSurveyModalProps): JSX.Element {
  const [draft, setDraft] = useState<SurveyDraft>(() =>
    createEmptySurveyDraft(loadTesterName(), defaultDevice),
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [showExtraComment, setShowExtraComment] = useState(false);
  const [showIdentityExtras, setShowIdentityExtras] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<SubmittedSurveyRecord | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const hasAdvancedRef = useRef(false);

  const nameInputId = useId();
  const keepInputId = useId();
  const simplifyInputId = useId();
  const commentInputId = useId();
  const extraCommentPanelId = useId();
  const identityPanelId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive fallback for browsers without native HTMLDialogElement `closedby="any"`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent): boolean => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent): void => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent): void => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const remembered = loadTesterName();
    setDraft((prev) => ({
      ...prev,
      testerName: remembered || prev.testerName,
      deviceUsed: defaultDevice,
    }));
    setStepIndex(0);
    setShowExtraComment(false);
    setShowIdentityExtras(false);
    setLastSubmitted(null);
    hasAdvancedRef.current = false;
  }, [open, defaultDevice]);

  useEffect(() => {
    if (!open || lastSubmitted || !hasAdvancedRef.current) return;
    stepHeadingRef.current?.focus();
  }, [open, lastSubmitted, stepIndex]);

  const handleRequestClose = (): void => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
      return;
    }
    onClose();
  };

  const goToStep = (nextIndex: number): void => {
    const clamped = Math.max(0, Math.min(SURVEY_STEPS.length - 1, nextIndex));
    hasAdvancedRef.current = true;
    setStepIndex(clamped);
  };

  const goNext = (): void => {
    if (stepIndex < SURVEY_STEPS.length - 1) {
      goToStep(stepIndex + 1);
    }
  };

  const goPrev = (): void => {
    if (stepIndex > 0) {
      goToStep(stepIndex - 1);
    }
  };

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
    setSubmitting(true);

    const record = await submitSurveyDraft(draft);
    onRecordSubmitted(record);
    setLastSubmitted(record);
    setSubmitting(false);
    setDraft(createEmptySurveyDraft(loadTesterName(), defaultDevice));
  };

  const currentStep = SURVEY_STEPS[stepIndex] ?? SURVEY_STEPS[0]!;
  const isLastStep = stepIndex === SURVEY_STEPS.length - 1;
  const activeDeviceLabel =
    DEVICE_USED_OPTIONS.find((opt) => opt.id === draft.deviceUsed)?.label ?? 'Smartphone';

  return (
    <dialog
      ref={dialogRef}
      className="proto-survey-dialog"
      aria-labelledby="survey-dialog-title"
      data-myrte-feedback-ui="true"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        if (open) {
          onClose();
        }
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {open ? (
        <>
          <div className="proto-modal-header">
            <div className="proto-inline-label">
              <MessageSquareIcon size={18} />
              <h1 id="survey-dialog-title" className="proto-modal-title">
                {lastSubmitted ? 'Merci pour votre avis !' : 'Donner mon avis'}
              </h1>
            </div>
            <div className="proto-actions-row">
              {!lastSubmitted ? (
                <span className="proto-survey-counter">
                  Étape {stepIndex + 1} / {SURVEY_STEPS.length}
                </span>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={<XIcon size={16} />}
                aria-label="Fermer le questionnaire"
                onClick={handleRequestClose}
              >
                <span className="proto-survey-close-label">Fermer</span>
              </Button>
            </div>
          </div>

          {lastSubmitted ? (
            <>
              <div className="proto-modal-body" role="status" aria-live="polite">
                <Card padding="md" variant="highlight">
                  <div className="proto-inline-label">
                    <CheckCircleIcon size={20} />
                    <strong>
                      {lastSubmitted.deliveryStatus === 'netlify'
                        ? 'Avis transmis avec succès via Netlify Forms.'
                        : lastSubmitted.deliveryStatus === 'local-file'
                          ? 'Avis enregistré dans .local-feedback/retours.md !'
                          : 'Avis enregistré localement dans ce navigateur.'}
                    </strong>
                  </div>
                  <p className="proto-card-text proto-mt-2">
                    {lastSubmitted.deliveryStatus === 'netlify'
                      ? `Votre questionnaire a bien été envoyé dans le tableau ${SURVEY_FORM_NAME} pour préparer la V2.`
                      : lastSubmitted.deliveryStatus === 'local-file'
                        ? `Votre avis a été sauvegardé automatiquement sur disque (.local-feedback/retours.md) et dans ce navigateur (${history.length} au total).`
                        : `En aperçu hors serveur, votre avis est sauvegardé dans ce navigateur (${history.length} au total) et exportable en JSON ci-dessous.`}
                  </p>
                </Card>
              </div>

              <div className="proto-modal-footer proto-modal-footer--wrap">
                <Button
                  type="button"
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
                <Button type="button" variant="primary" onClick={handleRequestClose}>
                  Retour au prototype
                </Button>
              </div>
            </>
          ) : (
            <form
              method="POST"
              className="proto-survey-form"
              aria-labelledby="survey-dialog-title"
              onSubmit={(e) => {
                e.preventDefault();
                if (isLastStep) {
                  void handleSubmit();
                } else {
                  goNext();
                }
              }}
            >
              <nav aria-label="Progression du questionnaire" className="proto-survey-progress">
                <ol className="proto-survey-progress__list">
                  {SURVEY_STEPS.map((step, idx) => {
                    const isDone = idx < stepIndex;
                    const isCurrent = idx === stepIndex;
                    return (
                      <li
                        key={step.id}
                        className="proto-survey-progress__item"
                        aria-current={isCurrent ? 'step' : undefined}
                      >
                        {isDone ? (
                          <button
                            type="button"
                            className="proto-survey-progress__bar proto-survey-progress__bar--done"
                            onClick={() => goToStep(idx)}
                            title={`Revenir à l’étape ${idx + 1} : ${step.shortLabel}`}
                          >
                            <span className="proto-sr-only">
                              Étape {idx + 1} : {step.shortLabel} (complétée)
                            </span>
                          </button>
                        ) : (
                          <span
                            className={`proto-survey-progress__bar ${
                              isCurrent ? 'proto-survey-progress__bar--active' : ''
                            }`.trim()}
                          >
                            <span className="proto-sr-only">
                              Étape {idx + 1} : {step.shortLabel}
                              {isCurrent ? ' (en cours)' : ''}
                            </span>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>

              <div key={currentStep.id} className="proto-survey-step">
                <div className="proto-survey-step__head">
                  <h2 ref={stepHeadingRef} tabIndex={-1} className="proto-survey-step__title">
                    {currentStep.title}
                  </h2>
                  <p className="proto-survey-step__sub">{currentStep.subtitle}</p>
                </div>

                {stepIndex === 0 ? (
                  <>
                    <fieldset className="proto-survey-fieldset">
                      <div className="proto-survey-question-row">
                        <legend className="proto-survey-question">
                          En ouvrant « Aujourd’hui », comprend-on en 3 secondes quoi faire ?
                        </legend>
                        <span className="proto-scale-label">
                          {CLARITY_SCORE_LABELS[draft.clarityScore - 1] ?? ''}
                        </span>
                      </div>
                      <div className="proto-rating-grid">
                        {[1, 2, 3, 4, 5].map((score) => {
                          const active = draft.clarityScore === score;
                          return (
                            <button
                              key={score}
                              type="button"
                              className={`proto-rating-tile ${active ? 'proto-rating-tile--active' : ''}`.trim()}
                              aria-pressed={active}
                              aria-label={`${score} sur 5 — ${CLARITY_SCORE_LABELS[score - 1] ?? ''}`}
                              onClick={() => setDraft((prev) => ({ ...prev, clarityScore: score }))}
                            >
                              {score}
                            </button>
                          );
                        })}
                      </div>
                      <div className="proto-rating-anchors" aria-hidden="true">
                        <span>1 · Confus</span>
                        <span>5 · Évident</span>
                      </div>
                    </fieldset>

                    <fieldset className="proto-survey-fieldset">
                      <div className="proto-survey-question-row">
                        <legend className="proto-survey-question">
                          Le bouton Plan B vous semble-t-il utile les soirs chargés ?
                        </legend>
                        <span className="proto-scale-label">
                          {PLAN_B_SCORE_LABELS[draft.planBScore - 1] ?? ''}
                        </span>
                      </div>
                      <div className="proto-rating-grid">
                        {[1, 2, 3, 4, 5].map((score) => {
                          const active = draft.planBScore === score;
                          return (
                            <button
                              key={score}
                              type="button"
                              className={`proto-rating-tile ${active ? 'proto-rating-tile--active' : ''}`.trim()}
                              aria-pressed={active}
                              aria-label={`${score} sur 5 — ${PLAN_B_SCORE_LABELS[score - 1] ?? ''}`}
                              onClick={() => setDraft((prev) => ({ ...prev, planBScore: score }))}
                            >
                              {score}
                            </button>
                          );
                        })}
                      </div>
                      <div className="proto-rating-anchors" aria-hidden="true">
                        <span>1 · Inutile</span>
                        <span>5 · Indispensable</span>
                      </div>
                    </fieldset>
                  </>
                ) : null}

                {stepIndex === 1 ? (
                  <>
                    <fieldset className="proto-survey-fieldset">
                      <legend className="proto-survey-question">
                        Dans « Bilan », le diagramme de flux vous paraît-il lisible ?
                      </legend>
                      <div className="proto-choice-stack">
                        {SANKEY_READABILITY_OPTIONS.map((opt) => {
                          const active = draft.sankeyReadability === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              className={`proto-choice-card ${active ? 'proto-choice-card--active' : ''}`.trim()}
                              aria-pressed={active}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  sankeyReadability: opt.id as SankeyReadabilityId,
                                }))
                              }
                            >
                              <span>{opt.label}</span>
                              <span className="proto-choice-card__check" aria-hidden="true">
                                {active ? <CheckCircleIcon size={18} /> : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <fieldset className="proto-survey-fieldset">
                      <legend className="proto-survey-question">
                        Garder les détails repliés (fiches « Repère », tiroirs) :
                      </legend>
                      <div className="proto-choice-stack">
                        {DISCLOSURE_USEFUL_OPTIONS.map((opt) => {
                          const active = draft.disclosureUseful === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              className={`proto-choice-card ${active ? 'proto-choice-card--active' : ''}`.trim()}
                              aria-pressed={active}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  disclosureUseful: opt.id as DisclosureUsefulId,
                                }))
                              }
                            >
                              <span>{opt.label}</span>
                              <span className="proto-choice-card__check" aria-hidden="true">
                                {active ? <CheckCircleIcon size={18} /> : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  </>
                ) : null}

                {stepIndex === 2 ? (
                  <fieldset className="proto-survey-fieldset">
                    <div className="proto-survey-question-row">
                      <legend className="proto-survey-question">
                        Dans « Cercle », qu’est-ce qui vous motive sans vous mettre la pression ?
                      </legend>
                      <span className="proto-survey-hint-pill">
                        {draft.socialPreferences.length} sélectionné
                        {draft.socialPreferences.length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="proto-survey-caption">Plusieurs choix possibles.</p>
                    <div className="proto-choice-grid">
                      {SOCIAL_PREFERENCE_OPTIONS.map((opt) => {
                        const active = draft.socialPreferences.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={`proto-choice-card proto-choice-card--tile ${active ? 'proto-choice-card--active' : ''}`.trim()}
                            aria-pressed={active}
                            onClick={() => toggleSocialPref(opt.id)}
                          >
                            <span className="proto-choice-card__lead">
                              <span className="proto-choice-card__icon" aria-hidden="true">
                                {renderSocialPreferenceIcon(opt.id)}
                              </span>
                              <span>{opt.label}</span>
                            </span>
                            <span className="proto-choice-card__check" aria-hidden="true">
                              {active ? <CheckCircleIcon size={18} /> : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ) : null}

                {stepIndex === 3 ? (
                  <>
                    <div className="proto-field">
                      <label htmlFor={keepInputId} className="proto-field__label">
                        Votre coup de cœur (à garder absolument)
                      </label>
                      <textarea
                        id={keepInputId}
                        name="must_keep_p0"
                        rows={2}
                        className="proto-textarea proto-survey-input"
                        placeholder="Ex. : Le Plan B en 1 clic, la vue simple du jour…"
                        value={draft.mustKeepP0}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, mustKeepP0: e.target.value }))
                        }
                      />
                    </div>

                    <div className="proto-field">
                      <label htmlFor={simplifyInputId} className="proto-field__label">
                        Un point confus ou à simplifier ?
                      </label>
                      <textarea
                        id={simplifyInputId}
                        name="to_simplify_p1"
                        rows={2}
                        className="proto-textarea proto-survey-input"
                        placeholder="Ex. : Trop d’options sur…, libellé peu clair sur…"
                        value={draft.toSimplifyP1}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, toSimplifyP1: e.target.value }))
                        }
                      />
                    </div>

                    <button
                      type="button"
                      className="proto-disclosure-toggle"
                      aria-expanded={showExtraComment}
                      aria-controls={extraCommentPanelId}
                      onClick={() => setShowExtraComment((prev) => !prev)}
                    >
                      <span>Ajouter une autre remarque ou idée libre</span>
                      <ChevronDownIcon
                        size={16}
                        className={`myrte-disclosure__chevron ${showExtraComment ? 'myrte-disclosure__chevron--open' : ''}`.trim()}
                      />
                    </button>

                    {showExtraComment ? (
                      <div id={extraCommentPanelId} className="proto-disclosure-panel">
                        <div className="proto-field">
                          <label htmlFor={commentInputId} className="proto-field__label">
                            Autre remarque libre
                          </label>
                          <textarea
                            id={commentInputId}
                            name="free_comment"
                            rows={2}
                            className="proto-textarea proto-survey-input"
                            placeholder="Ergonomie mobile, wording, sport manquant…"
                            value={draft.freeComment}
                            onChange={(e) =>
                              setDraft((prev) => ({ ...prev, freeComment: e.target.value }))
                            }
                          />
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : null}

                {stepIndex === 4 ? (
                  <>
                    <fieldset className="proto-survey-fieldset">
                      <legend className="proto-survey-question">
                        Partant pour tester la vraie version connectée (4 sem.) ?
                      </legend>
                      <div className="proto-choice-stack">
                        {BETA_INTEREST_OPTIONS.map((opt) => {
                          const active = draft.betaInterest === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              className={`proto-choice-card ${active ? 'proto-choice-card--active' : ''}`.trim()}
                              aria-pressed={active}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  betaInterest: opt.id as BetaInterestId,
                                }))
                              }
                            >
                              <span>{opt.label}</span>
                              <span className="proto-choice-card__check" aria-hidden="true">
                                {active ? <CheckCircleIcon size={18} /> : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <fieldset className="proto-survey-fieldset">
                      <legend className="proto-survey-question">Votre lien avec le projet :</legend>
                      <div className="proto-choice-grid">
                        {TESTER_CIRCLE_OPTIONS.map((opt) => {
                          const active = draft.testerCircle === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              className={`proto-choice-card ${active ? 'proto-choice-card--active' : ''}`.trim()}
                              aria-pressed={active}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  testerCircle: opt.id as TesterCircleId,
                                }))
                              }
                            >
                              <span>{opt.label}</span>
                              <span className="proto-choice-card__check" aria-hidden="true">
                                {active ? <CheckCircleIcon size={18} /> : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <button
                      type="button"
                      className="proto-disclosure-toggle"
                      aria-expanded={showIdentityExtras}
                      aria-controls={identityPanelId}
                      onClick={() => setShowIdentityExtras((prev) => !prev)}
                    >
                      <span>
                        Prénom &amp; appareil (facultatif · {draft.testerName.trim() || 'Anonyme'} ·{' '}
                        {activeDeviceLabel})
                      </span>
                      <ChevronDownIcon
                        size={16}
                        className={`myrte-disclosure__chevron ${showIdentityExtras ? 'myrte-disclosure__chevron--open' : ''}`.trim()}
                      />
                    </button>

                    {showIdentityExtras ? (
                      <div id={identityPanelId} className="proto-disclosure-panel">
                        <div className="proto-field">
                          <label htmlFor={nameInputId} className="proto-field__label">
                            Prénom ou surnom (facultatif)
                          </label>
                          <input
                            id={nameInputId}
                            name="tester_name"
                            type="text"
                            autoComplete="given-name"
                            enterKeyHint="done"
                            maxLength={60}
                            className="proto-input proto-survey-input"
                            placeholder="Ex. : Prisca, William, Thomas… (vide = anonyme)"
                            value={draft.testerName}
                            onChange={(e) => {
                              const val = e.target.value;
                              saveTesterName(val);
                              setDraft((prev) => ({ ...prev, testerName: val }));
                            }}
                          />
                        </div>

                        <fieldset className="proto-survey-fieldset">
                          <legend className="proto-field__label">Vous testez plutôt sur :</legend>
                          <div className="proto-choice-stack">
                            {DEVICE_USED_OPTIONS.map((opt) => {
                              const active = draft.deviceUsed === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  className={`proto-choice-card ${active ? 'proto-choice-card--active' : ''}`.trim()}
                                  aria-pressed={active}
                                  onClick={() =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      deviceUsed: opt.id as DeviceUsedId,
                                    }))
                                  }
                                >
                                  <span className="proto-choice-card__lead">
                                    <span className="proto-choice-card__icon" aria-hidden="true">
                                      {renderDeviceIcon(opt.id)}
                                    </span>
                                    <span>{opt.label}</span>
                                  </span>
                                  <span className="proto-choice-card__check" aria-hidden="true">
                                    {active ? <CheckCircleIcon size={18} /> : null}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </fieldset>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>

              <div className="proto-modal-footer">
                {stepIndex === 0 ? (
                  <span className="proto-survey-hint">
                    <ShieldCheckIcon size={15} />
                    <span>Anonyme par défaut</span>
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    icon={<ArrowRightIcon size={16} className="proto-icon-flip" />}
                    onClick={goPrev}
                  >
                    Précédent
                  </Button>
                )}

                {isLastStep ? (
                  <Button
                    key="survey-submit-btn"
                    type="submit"
                    variant="primary"
                    size="md"
                    icon={<SendIcon size={16} />}
                    disabled={submitting}
                  >
                    {submitting ? 'Envoi en cours…' : 'Envoyer mon avis'}
                  </Button>
                ) : (
                  <Button
                    key="survey-next-btn"
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={goNext}
                  >
                    <span className="proto-btn-inline">
                      <span>Continuer</span>
                      <ArrowRightIcon size={16} />
                    </span>
                  </Button>
                )}
              </div>
            </form>
          )}
        </>
      ) : null}
    </dialog>
  );
}
