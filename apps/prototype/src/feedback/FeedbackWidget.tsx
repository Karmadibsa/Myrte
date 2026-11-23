import { useEffect, useId, useRef, useState, type JSX } from 'react';
import {
  BugIcon,
  Button,
  Card,
  CheckCircleIcon,
  ChevronDownIcon,
  CrosshairIcon,
  DownloadIcon,
  EyeIcon,
  LightbulbIcon,
  SendIcon,
  ShieldCheckIcon,
  StatusBadge,
  TrashIcon,
  XIcon,
} from '@myrte/ui';
import {
  BUG_SEVERITY_OPTIONS,
  buildNetlifyPayloadFields,
  createEmptyDraft,
  encodeNetlifyFormBody,
  exportFeedbackHistoryJson,
  extractSafeTargetFromElement,
  findSafeTargetElement,
  formatViewportLabel,
  loadTesterName,
  saveTesterName,
  type FeedbackContextMeta,
  type FeedbackDraft,
  type FeedbackTarget,
  type FeedbackWidgetMode,
  type SubmittedFeedbackRecord,
} from './feedback-types';

export interface FeedbackWidgetProps {
  mode: FeedbackWidgetMode;
  onChangeMode: (next: FeedbackWidgetMode) => void;
  contextMeta: FeedbackContextMeta;
  history: readonly SubmittedFeedbackRecord[];
  onRecordSubmitted: (record: SubmittedFeedbackRecord) => void;
  onClearHistory: () => void;
}

interface HighlightBox {
  top: number;
  left: number;
  width: number;
  height: number;
  breadcrumb: string;
}

interface PendingTouchTarget {
  element: Element | null;
  target: FeedbackTarget;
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

export function FeedbackWidget({
  mode,
  onChangeMode,
  contextMeta,
  history,
  onRecordSubmitted,
  onClearHistory,
}: FeedbackWidgetProps): JSX.Element | null {
  const [draft, setDraft] = useState<FeedbackDraft>(() =>
    createEmptyDraft('bug', loadTesterName()),
  );
  const [selectedTarget, setSelectedTarget] = useState<FeedbackTarget | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<SubmittedFeedbackRecord | null>(null);
  const [highlight, setHighlight] = useState<HighlightBox | null>(null);
  const [pendingTouchTarget, setPendingTouchTarget] = useState<PendingTouchTarget | null>(null);

  const hoveredElRef = useRef<Element | null>(null);
  const wasTouchRef = useRef(false);
  const lastTouchTimeRef = useRef(0);
  const pendingTouchRef = useRef<PendingTouchTarget | null>(null);
  const prevModeRef = useRef<FeedbackWidgetMode>(mode);
  const testerInputId = useId();
  const titleInputId = useId();
  const descInputId = useId();
  const detailsInputId = useId();

  useEffect(() => {
    const prevMode = prevModeRef.current;
    prevModeRef.current = mode;
    if (prevMode === 'idle' && (mode === 'selecting' || mode === 'form')) {
      const remembered = loadTesterName();
      if (remembered) {
        setDraft((prev) => (prev.testerName.trim() ? prev : { ...prev, testerName: remembered }));
      }
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'selecting') {
      hoveredElRef.current = null;
      wasTouchRef.current = false;
      pendingTouchRef.current = null;
      setPendingTouchTarget(null);
      setHighlight(null);
      return;
    }

    const updateHighlightFromElement = (rawTarget: EventTarget | null): void => {
      if (!(rawTarget instanceof Element)) {
        hoveredElRef.current = null;
        setHighlight(null);
        return;
      }
      if (rawTarget.closest('[data-myrte-feedback-ui="true"]')) {
        return;
      }
      const match = findSafeTargetElement(rawTarget);
      if (!(match instanceof Element)) {
        hoveredElRef.current = null;
        setHighlight(null);
        return;
      }
      const safe = extractSafeTargetFromElement(match, contextMeta.fallbackScreen);
      if (!safe) {
        hoveredElRef.current = null;
        setHighlight(null);
        return;
      }
      const rect = match.getBoundingClientRect();
      hoveredElRef.current = match;
      setHighlight({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        breadcrumb: safe.breadcrumb,
      });
    };

    const pickTargetFromEvent = (rawTarget: EventTarget | null): void => {
      const el = rawTarget instanceof Element ? rawTarget : null;
      const safe = extractSafeTargetFromElement(el, contextMeta.fallbackScreen);
      setSelectedTarget(
        safe ?? {
          screen: contextMeta.fallbackScreen,
          type: 'zone',
          label: 'Zone générale de l’écran',
          breadcrumb: `${contextMeta.fallbackScreen} → Zone générale de l’écran`,
        },
      );
      setValidationError(null);
      onChangeMode('form');
    };

    const handleMouseMove = (event: MouseEvent): void => {
      if (Date.now() - lastTouchTimeRef.current > 800) {
        wasTouchRef.current = false;
      }
      updateHighlightFromElement(event.target);
    };

    const handleFocusIn = (event: FocusEvent): void => {
      updateHighlightFromElement(event.target);
    };

    const handleTouchStart = (event: TouchEvent): void => {
      wasTouchRef.current = true;
      lastTouchTimeRef.current = Date.now();
      updateHighlightFromElement(event.target);
    };

    const handleClickCapture = (event: MouseEvent): void => {
      if (
        event.target instanceof Element &&
        event.target.closest('[data-myrte-feedback-ui="true"]')
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      const el = event.target instanceof Element ? event.target : null;
      const rawMatch = el ? findSafeTargetElement(el) : null;
      const matchedEl = rawMatch instanceof Element ? rawMatch : null;
      const resolvedTarget = extractSafeTargetFromElement(el, contextMeta.fallbackScreen) ?? {
        screen: contextMeta.fallbackScreen,
        type: 'zone',
        label: 'Zone générale de l’écran',
        breadcrumb: `${contextMeta.fallbackScreen} → Zone générale de l’écran`,
      };

      const isTouchFlow = wasTouchRef.current || Date.now() - lastTouchTimeRef.current < 800;
      if (isTouchFlow) {
        const currentPending = pendingTouchRef.current;
        const isSameTarget =
          currentPending !== null &&
          ((matchedEl !== null && currentPending.element === matchedEl) ||
            (matchedEl === null &&
              currentPending.element === null &&
              currentPending.target.breadcrumb === resolvedTarget.breadcrumb));

        if (!isSameTarget) {
          const nextPending: PendingTouchTarget = {
            element: matchedEl,
            target: resolvedTarget,
          };
          pendingTouchRef.current = nextPending;
          setPendingTouchTarget(nextPending);
          updateHighlightFromElement(event.target);
          return;
        }
      }

      pendingTouchRef.current = null;
      setPendingTouchTarget(null);
      setSelectedTarget(resolvedTarget);
      setValidationError(null);
      onChangeMode('form');
    };

    const handleKeyDownCapture = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onChangeMode('idle');
        return;
      }
      if (event.key === 'Enter') {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-myrte-feedback-ui="true"]')
        ) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        pickTargetFromEvent(event.target);
      }
    };

    const handleViewportChange = (): void => {
      const current = hoveredElRef.current;
      if (!current || !document.contains(current)) {
        setHighlight(null);
        return;
      }
      const rect = current.getBoundingClientRect();
      setHighlight((prev) =>
        prev
          ? {
              ...prev,
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }
          : null,
      );
    };

    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('touchstart', handleTouchStart, true);
    document.addEventListener('click', handleClickCapture, true);
    document.addEventListener('keydown', handleKeyDownCapture, true);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove, true);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('touchstart', handleTouchStart, true);
      document.removeEventListener('click', handleClickCapture, true);
      document.removeEventListener('keydown', handleKeyDownCapture, true);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [mode, contextMeta.fallbackScreen, onChangeMode]);

  useEffect(() => {
    if (mode !== 'form' && mode !== 'preview' && mode !== 'sent' && mode !== 'history') {
      return;
    }
    const handleEsc = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (mode === 'sent') {
          setDraft(createEmptyDraft('bug', loadTesterName()));
          setSelectedTarget(null);
        }
        onChangeMode('idle');
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [mode, onChangeMode]);

  if (mode === 'idle') {
    return null;
  }

  const resetAndClose = (): void => {
    setDraft(createEmptyDraft('bug', loadTesterName()));
    setSelectedTarget(null);
    pendingTouchRef.current = null;
    setPendingTouchTarget(null);
    setShowDetails(false);
    setValidationError(null);
    onChangeMode('idle');
  };

  const handleChooseNoSpecificElement = (): void => {
    setSelectedTarget(null);
    pendingTouchRef.current = null;
    setPendingTouchTarget(null);
    setValidationError(null);
    onChangeMode('form');
  };

  const handleConfirmTouchTarget = (): void => {
    if (!pendingTouchTarget) return;
    setSelectedTarget(pendingTouchTarget.target);
    pendingTouchRef.current = null;
    setPendingTouchTarget(null);
    setValidationError(null);
    onChangeMode('form');
  };

  const handleGoToPreview = (): void => {
    if (draft.description.trim().length < 3) {
      setValidationError(
        draft.kind === 'bug'
          ? 'Merci d’indiquer brièvement ce qui s’est passé avant d’afficher l’aperçu.'
          : 'Merci de décrire brièvement votre idée avant d’afficher l’aperçu.',
      );
      return;
    }
    setValidationError(null);
    onChangeMode('preview');
  };

  const handleConfirmSend = async (): Promise<void> => {
    if (submitting) return;
    setSubmitting(true);

    const fields = buildNetlifyPayloadFields(draft, selectedTarget, contextMeta);
    const body = encodeNetlifyFormBody(fields);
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

    const record: SubmittedFeedbackRecord = {
      id: `fb-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      deliveryStatus,
      feedback_type: draft.kind,
      title: fields.title || (draft.kind === 'bug' ? 'Signalement sans titre' : 'Idée sans titre'),
      description: fields.description ?? '',
      details: fields.details ?? '',
      severity: fields.severity ?? '',
      tester_name: fields.tester_name ?? '',
      target_screen: fields.target_screen ?? contextMeta.fallbackScreen,
      target_type: fields.target_type ?? 'general',
      target_label: fields.target_label ?? 'Retour général',
      target_breadcrumb:
        selectedTarget?.breadcrumb ??
        `${contextMeta.fallbackScreen} → Retour général (sans élément précis)`,
      viewport_mode: fields.viewport_mode ?? formatViewportLabel(contextMeta.viewportMode),
      theme: contextMeta.theme,
      persona: contextMeta.persona,
      app_version: contextMeta.appVersion,
    };

    onRecordSubmitted(record);
    setLastSubmitted(record);
    setSubmitting(false);
    setDraft(createEmptyDraft('bug', loadTesterName()));
    setSelectedTarget(null);
    setShowDetails(false);
    onChangeMode('sent');
  };

  if (mode === 'selecting') {
    return (
      <>
        {highlight ? (
          <div
            className="proto-picker-highlight"
            style={{
              top: `${Math.max(4, highlight.top)}px`,
              left: `${Math.max(4, highlight.left)}px`,
              width: `${Math.max(24, highlight.width)}px`,
              height: `${Math.max(24, highlight.height)}px`,
            }}
            aria-hidden="true"
          >
            <div className="proto-picker-tooltip">{highlight.breadcrumb}</div>
          </div>
        ) : null}

        <div
          className="proto-picker-banner"
          data-myrte-feedback-ui="true"
          role="region"
          aria-label="Mode sélection visuelle d'un élément"
        >
          <div className="proto-picker-banner__text">
            <CrosshairIcon size={18} />
            <div>
              <strong>
                {pendingTouchTarget
                  ? `Élément pointé : ${pendingTouchTarget.target.breadcrumb}`
                  : 'Cliquez ou touchez ce que vous voulez signaler'}
              </strong>
              <span className="proto-picker-banner__sub">
                {pendingTouchTarget
                  ? 'Touchez « Choisir cet élément » (ou touchez une 2ᵉ fois l’élément) pour ouvrir le formulaire.'
                  : 'Le clic habituel est temporairement désactivé pour pointer l’élément exact.'}
              </span>
            </div>
          </div>
          <div className="proto-picker-banner__actions">
            {pendingTouchTarget ? (
              <Button variant="primary" size="sm" onClick={handleConfirmTouchTarget}>
                Choisir cet élément
              </Button>
            ) : null}
            <Button variant="secondary" size="sm" onClick={handleChooseNoSpecificElement}>
              Pas d’élément précis
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<XIcon size={15} />}
              onClick={() => onChangeMode('idle')}
            >
              Annuler (Échap)
            </Button>
          </div>
        </div>
      </>
    );
  }

  const previewFields = buildNetlifyPayloadFields(draft, selectedTarget, contextMeta);

  return (
    <div className="proto-modal-backdrop" data-myrte-feedback-ui="true">
      <button
        type="button"
        className="proto-modal-scrim"
        tabIndex={-1}
        aria-label="Fermer l’arrière-plan de la fenêtre Bug ou idée"
        onClick={resetAndClose}
      />
      <Card
        padding="lg"
        variant="default"
        className="proto-modal-card"
        as="section"
        aria-label="Module Bug ou idée"
      >
        <div role="dialog" aria-modal="true" aria-labelledby="feedback-dialog-title">
          <div className="proto-modal-header">
            <div className="proto-inline-label">
              <CrosshairIcon size={18} />
              <h2 id="feedback-dialog-title" className="proto-modal-title">
                {mode === 'history'
                  ? `Mes retours envoyés (${history.length})`
                  : mode === 'sent'
                    ? 'Retour enregistré'
                    : mode === 'preview'
                      ? 'Aperçu avant envoi'
                      : 'Signaler un bug ou proposer une idée'}
              </h2>
            </div>
            <div className="proto-actions-row">
              {mode !== 'history' ? (
                <Button variant="ghost" size="sm" onClick={() => onChangeMode('history')}>
                  Mes retours ({history.length})
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                icon={<XIcon size={16} />}
                aria-label="Fermer la fenêtre Bug ou idée"
                onClick={resetAndClose}
              >
                Fermer
              </Button>
            </div>
          </div>

          {mode === 'form' ? (
            <div className="proto-modal-body">
              <div className="proto-target-box">
                <div className="proto-target-box__info">
                  <span className="proto-target-box__kicker">Élément concerné</span>
                  <strong className="proto-target-box__crumb">
                    {selectedTarget
                      ? selectedTarget.breadcrumb
                      : `${contextMeta.fallbackScreen} → Retour général (aucun élément précis)`}
                  </strong>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<CrosshairIcon size={14} />}
                  onClick={() => onChangeMode('selecting')}
                >
                  Changer d’élément
                </Button>
              </div>

              <div className="proto-kind-switch" role="group" aria-label="Type de retour">
                <button
                  type="button"
                  className={`proto-kind-btn ${draft.kind === 'bug' ? 'proto-kind-btn--active' : ''}`.trim()}
                  aria-pressed={draft.kind === 'bug'}
                  onClick={() => setDraft((prev) => ({ ...prev, kind: 'bug' }))}
                >
                  <BugIcon size={16} />
                  <span>Un bug (quelque chose bloque)</span>
                </button>
                <button
                  type="button"
                  className={`proto-kind-btn ${draft.kind === 'idea' ? 'proto-kind-btn--active' : ''}`.trim()}
                  aria-pressed={draft.kind === 'idea'}
                  onClick={() => setDraft((prev) => ({ ...prev, kind: 'idea' }))}
                >
                  <LightbulbIcon size={16} />
                  <span>Une idée (suggestion)</span>
                </button>
              </div>

              <div className="proto-field">
                <label htmlFor={titleInputId} className="proto-field__label">
                  Titre court (facultatif)
                </label>
                <input
                  id={titleInputId}
                  type="text"
                  className="proto-input"
                  maxLength={100}
                  placeholder={
                    draft.kind === 'bug'
                      ? 'Ex. : Le bouton ne décale pas au mardi'
                      : 'Ex. : Raccourci Repos choisi plus visible'
                  }
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="proto-field">
                <label htmlFor={testerInputId} className="proto-field__label">
                  Votre prénom (facultatif — mémorisé localement)
                </label>
                <input
                  id={testerInputId}
                  type="text"
                  className="proto-input"
                  maxLength={60}
                  placeholder="Ex. : Prisca, Stéphane, Thomas… (laisser vide pour anonymat)"
                  value={draft.testerName}
                  onChange={(e) => {
                    const value = e.target.value;
                    saveTesterName(value);
                    setDraft((prev) => ({ ...prev, testerName: value }));
                  }}
                />
              </div>

              <div className="proto-accordion-box">
                <button
                  type="button"
                  className="proto-accordion-trigger"
                  aria-expanded={showDetails}
                  onClick={() => setShowDetails((prev) => !prev)}
                >
                  <span>Préciser (facultatif)</span>
                  <ChevronDownIcon
                    size={16}
                    className={`myrte-disclosure__chevron ${showDetails ? 'myrte-disclosure__chevron--open' : ''}`.trim()}
                  />
                </button>
                {showDetails ? (
                  <div className="proto-accordion-content">
                    {draft.kind === 'bug' ? (
                      <div className="proto-field">
                        <span className="proto-field__label">Gravité perçue</span>
                        <div className="proto-chip-row">
                          {BUG_SEVERITY_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              className={`proto-chip ${draft.severity === opt.id ? 'proto-chip--active' : ''}`.trim()}
                              aria-pressed={draft.severity === opt.id}
                              onClick={() => setDraft((prev) => ({ ...prev, severity: opt.id }))}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <div className="proto-field">
                      <label htmlFor={detailsInputId} className="proto-field__label">
                        {draft.kind === 'bug'
                          ? 'Comment reproduire ?'
                          : 'Quel problème cela résoudrait-il ?'}
                      </label>
                      <textarea
                        id={detailsInputId}
                        rows={2}
                        className="proto-textarea"
                        placeholder={
                          draft.kind === 'bug'
                            ? 'Ex. : Sur mobile, je clique sur Plan de secours puis...'
                            : 'Ex. : Cela éviterait de chercher dans le menu le dimanche'
                        }
                        value={draft.details}
                        onChange={(e) => setDraft((prev) => ({ ...prev, details: e.target.value }))}
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="proto-field">
                <label htmlFor={descInputId} className="proto-field__label">
                  {draft.kind === 'bug' ? 'Que s’est-il passé ? *' : 'Quelle est votre idée ? *'}
                </label>
                <textarea
                  id={descInputId}
                  rows={3}
                  className="proto-textarea"
                  placeholder={
                    draft.kind === 'bug'
                      ? 'Décrivez simplement ce que vous attendiez et ce qui s’est affiché.'
                      : 'Expliquez en quelques mots ce qui rendrait cet écran plus clair ou plus utile.'
                  }
                  value={draft.description}
                  onChange={(e) => {
                    setValidationError(null);
                    setDraft((prev) => ({ ...prev, description: e.target.value }));
                  }}
                />
              </div>

              {validationError ? (
                <div className="proto-inline-error" role="alert">
                  {validationError}
                </div>
              ) : null}

              <div className="proto-modal-footer">
                <Button variant="ghost" onClick={resetAndClose}>
                  Annuler
                </Button>
                <Button variant="primary" icon={<EyeIcon size={16} />} onClick={handleGoToPreview}>
                  Voir l’aperçu
                </Button>
              </div>
            </div>
          ) : null}

          {mode === 'preview' ? (
            <div className="proto-modal-body">
              <Card padding="md" variant="subtle">
                <div className="proto-preview-meta-head">
                  <StatusBadge tone={draft.kind === 'bug' ? 'danger' : 'brand'}>
                    {draft.kind === 'bug' ? 'Un bug' : 'Une idée'}
                  </StatusBadge>
                  {draft.kind === 'bug' ? (
                    <StatusBadge tone="warning">{previewFields.severity}</StatusBadge>
                  ) : null}
                </div>
                <h3 className="proto-card-title">
                  {previewFields.title ||
                    (draft.kind === 'bug' ? 'Signalement de bug' : 'Proposition d’amélioration')}
                </h3>
                <p className="proto-card-text">
                  <strong>Élément concerné :</strong>{' '}
                  {selectedTarget
                    ? selectedTarget.breadcrumb
                    : `${contextMeta.fallbackScreen} → Retour général`}
                </p>
                <p className="proto-preview-paragraph">{previewFields.description}</p>
                {previewFields.details ? (
                  <p className="proto-card-text">
                    <strong>Précisions :</strong> {previewFields.details}
                  </p>
                ) : null}
              </Card>

              <div className="proto-privacy-box">
                <div className="proto-inline-label">
                  <ShieldCheckIcon size={16} />
                  <strong>Contexte technique transmis (Privacy by Design)</strong>
                </div>
                <p className="proto-card-text">
                  Aucune donnée personnelle saisie dans l’application (poids, notes, messages
                  privés) n’est capturée. Seuls ces repères structurels seront envoyés :
                </p>
                <dl className="proto-meta-grid">
                  <div>
                    <dt>Écran</dt>
                    <dd>{previewFields.target_screen}</dd>
                  </div>
                  <div>
                    <dt>Libellé statique</dt>
                    <dd>{previewFields.target_label}</dd>
                  </div>
                  <div>
                    <dt>Format / Thème</dt>
                    <dd>
                      {previewFields.viewport_mode} · {previewFields.theme}
                    </dd>
                  </div>
                  <div>
                    <dt>Profil / Version</dt>
                    <dd>
                      {previewFields.persona} · {previewFields.app_version}
                    </dd>
                  </div>
                  <div>
                    <dt>Testeur (facultatif)</dt>
                    <dd>{previewFields.tester_name || 'Anonyme'}</dd>
                  </div>
                </dl>
              </div>

              <div className="proto-modal-footer">
                <Button variant="secondary" onClick={() => onChangeMode('form')}>
                  Modifier
                </Button>
                <Button
                  variant="primary"
                  icon={<SendIcon size={16} />}
                  disabled={submitting}
                  onClick={() => void handleConfirmSend()}
                >
                  {submitting ? 'Envoi en cours...' : 'Confirmer et envoyer'}
                </Button>
              </div>
            </div>
          ) : null}

          {mode === 'sent' && lastSubmitted ? (
            <div className="proto-modal-body">
              <Card padding="md" variant="highlight">
                <div className="proto-inline-label">
                  <CheckCircleIcon size={20} />
                  <strong>
                    {lastSubmitted.deliveryStatus === 'netlify'
                      ? 'Merci ! Votre retour a été envoyé via Netlify Forms.'
                      : 'Merci ! Votre retour est enregistré localement (mode aperçu local).'}
                  </strong>
                </div>
                <p className="proto-card-text proto-mt-2">
                  {lastSubmitted.deliveryStatus === 'netlify'
                    ? 'L’équipe le recevra dans le tableau Netlify Forms (myrte-feedback). Une copie reste également consultable dans votre navigateur.'
                    : 'Sur Netlify en ligne, ce bouton poste directement vers Netlify Forms. En aperçu local ou hors ligne, votre retour est sauvegardé dans ce navigateur et exportable en JSON.'}
                </p>
                <p className="proto-card-text proto-mt-2">
                  <strong>Référence :</strong> {lastSubmitted.target_breadcrumb}
                </p>
              </Card>

              <div className="proto-modal-footer">
                <Button variant="secondary" onClick={() => onChangeMode('history')}>
                  Voir mes retours ({history.length})
                </Button>
                <Button variant="primary" onClick={resetAndClose}>
                  Fermer
                </Button>
              </div>
            </div>
          ) : null}

          {mode === 'history' ? (
            <div className="proto-modal-body">
              {history.length === 0 ? (
                <Card padding="md" variant="subtle">
                  <p className="proto-card-text">
                    Aucun signalement enregistré pour le moment dans ce navigateur. Pointez un
                    élément de l’écran pour tester l’envoi !
                  </p>
                </Card>
              ) : (
                <div className="proto-history-list">
                  {history.map((item) => (
                    <Card key={item.id} padding="sm" variant="subtle">
                      <div className="proto-inline-between">
                        <div className="proto-inline-label">
                          <StatusBadge tone={item.feedback_type === 'bug' ? 'danger' : 'brand'}>
                            {item.feedback_type === 'bug' ? 'Bug' : 'Idée'}
                          </StatusBadge>
                          <strong>{item.title}</strong>
                        </div>
                        <StatusBadge tone={item.deliveryStatus === 'netlify' ? 'success' : 'info'}>
                          {item.deliveryStatus === 'netlify' ? 'Netlify Forms' : 'Local'}
                        </StatusBadge>
                      </div>
                      <div className="proto-history-meta">
                        {item.target_breadcrumb}
                        {item.tester_name ? ` · Par ${item.tester_name}` : ''}
                      </div>
                      <p className="proto-card-text">{item.description}</p>
                    </Card>
                  ))}
                </div>
              )}

              <div className="proto-modal-footer proto-modal-footer--wrap">
                <div className="proto-actions-row">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<DownloadIcon size={15} />}
                    disabled={history.length === 0}
                    onClick={() =>
                      triggerJsonDownload(
                        'myrte-feedback-history.json',
                        exportFeedbackHistoryJson(history),
                      )
                    }
                  >
                    Exporter en JSON
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<TrashIcon size={15} />}
                    disabled={history.length === 0}
                    onClick={onClearHistory}
                  >
                    Effacer
                  </Button>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<CrosshairIcon size={15} />}
                  onClick={() => {
                    setDraft(createEmptyDraft('bug', loadTesterName()));
                    setSelectedTarget(null);
                    setValidationError(null);
                    onChangeMode('selecting');
                  }}
                >
                  Nouveau signalement
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
