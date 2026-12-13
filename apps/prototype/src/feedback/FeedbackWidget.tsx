import { useEffect, useId, useRef, useState, type JSX } from 'react';
import { createPortal } from 'react-dom';
import {
  BugIcon,
  Button,
  Card,
  CheckCircleIcon,
  ChevronDownIcon,
  CopyIcon,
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
import { captureContextScreenshot, dataUrlToBlob } from './capture-context-screenshot';
import { formatDiagnosticsSummaryLine, getDiagnosticSnapshot } from './feedback-diagnostics';
import { buildFeedbackZipBlob, formatFeedbackMarkdown } from './feedback-export';
import {
  BUG_SEVERITY_OPTIONS,
  buildNetlifyPayloadFields,
  createEmptyDraft,
  encodeNetlifyFormBody,
  exportFeedbackHistoryJson,
  extractFineTargetFromElement,
  formatClickPoint,
  formatTargetRect,
  formatViewportLabel,
  loadTesterName,
  resolveFineTargetHierarchy,
  saveTesterName,
  type CapturedContextScreenshot,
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
  dimsLabel: string;
  depthIndex: number;
  maxDepth: number;
  flipTooltipBelow: boolean;
  alignTooltipRight: boolean;
}

interface PendingTouchTarget {
  element: Element | null;
  target: FeedbackTarget;
  clickCoords?: { clientX: number; clientY: number };
}

function isLocalHostname(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '';
}

function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function triggerJsonDownload(filename: string, content: string): void {
  triggerBlobDownload(filename, new Blob([content], { type: 'application/json;charset=utf-8' }));
}

function triggerCaptureDownload(filename: string, dataUrl: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

async function submitFeedbackDraft(
  draft: FeedbackDraft,
  selectedTarget: FeedbackTarget | null,
  contextMeta: FeedbackContextMeta,
  capturedScreenshot: CapturedContextScreenshot | null,
  includeScreenshot: boolean,
): Promise<SubmittedFeedbackRecord> {
  const attachShot = Boolean(includeScreenshot && capturedScreenshot);
  const diagnostics = getDiagnosticSnapshot();
  const fields = buildNetlifyPayloadFields(draft, selectedTarget, contextMeta, {
    screenshotIncluded: attachShot,
  });
  fields.diagnostics_summary = formatDiagnosticsSummaryLine(diagnostics);

  const record: SubmittedFeedbackRecord = {
    id: `fb-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    deliveryStatus: 'local-only',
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
    ...(selectedTarget?.selectorHint ? { target_selector: selectedTarget.selectorHint } : {}),
    ...(fields.target_rect ? { target_rect: fields.target_rect } : {}),
    ...(fields.click_point ? { click_point: fields.click_point } : {}),
    screenshot_included: attachShot,
    ...(attachShot && capturedScreenshot
      ? { screenshot_data_url: capturedScreenshot.dataUrl }
      : {}),
    viewport_mode: fields.viewport_mode ?? formatViewportLabel(contextMeta.viewportMode),
    theme: contextMeta.theme,
    persona: contextMeta.persona,
    diagnostics,
    app_version: contextMeta.appVersion,
  };

  if (isLocalHostname()) {
    try {
      const localRes = await fetch('/__local-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'feedback', record }),
      });
      if (localRes.ok) {
        return { ...record, deliveryStatus: 'local-file' };
      }
    } catch {
      // Static local preview without middleware: fallback to browser localStorage
    }
    return record;
  }

  try {
    const screenshotBlob =
      attachShot && capturedScreenshot ? dataUrlToBlob(capturedScreenshot.dataUrl) : null;
    let response: Response;
    if (screenshotBlob) {
      const formData = new FormData();
      formData.set('form-name', 'myrte-feedback');
      for (const [key, value] of Object.entries(fields)) {
        formData.set(key, value);
      }
      const ext = screenshotBlob.type.includes('webp') ? 'webp' : 'png';
      formData.set('screenshot', screenshotBlob, `myrte-capture.${ext}`);
      response = await fetch('/__forms.html', { method: 'POST', body: formData });
    } else {
      response = await fetch('/__forms.html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeNetlifyFormBody(fields),
      });
    }
    if (response.ok) {
      return { ...record, deliveryStatus: 'netlify' };
    }
  } catch {
    // Fallback below
  }

  return record;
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
  const [capturedScreenshot, setCapturedScreenshot] = useState<CapturedContextScreenshot | null>(
    null,
  );
  const [includeScreenshot, setIncludeScreenshot] = useState(true);
  const [capturingScreenshot, setCapturingScreenshot] = useState(false);
  const [zoomedCapture, setZoomedCapture] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openDialogEl, setOpenDialogEl] = useState<Element | null>(null);

  const rootOverlayRef = useRef<HTMLDivElement | null>(null);
  const hoveredElRef = useRef<Element | null>(null);
  const leafElRef = useRef<Element | null>(null);
  const hierarchyRef = useRef<Element[]>([]);
  const depthIndexRef = useRef(0);
  const captureInFlightRef = useRef(false);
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
    if (mode === 'idle') {
      setCapturedScreenshot(null);
      setIncludeScreenshot(true);
      setZoomedCapture(false);
      setCapturingScreenshot(false);
      setConfirmDiscard(false);
      setCopiedId(null);
      captureInFlightRef.current = false;
    }
  }, [mode]);

  // QA-02: Portal feedback overlay into active native <dialog open> Top Layer (preserving React event delegation)
  useEffect(() => {
    if (mode === 'idle' || typeof document === 'undefined') {
      setOpenDialogEl(null);
      return;
    }

    const syncTopLayer = (): void => {
      const openDialog = document.querySelector('dialog[open]');
      setOpenDialogEl((prev) => (prev === openDialog ? prev : openDialog));
    };

    syncTopLayer();
    const observer = new MutationObserver(syncTopLayer);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    return () => observer.disconnect();
  }, [mode]);

  const applyHighlightForElement = (
    match: Element,
    depthIndex: number,
    maxDepth: number,
  ): HighlightBox | null => {
    const safe = extractFineTargetFromElement(match, contextMeta.fallbackScreen);
    if (!safe) return null;
    const rect = match.getBoundingClientRect();
    hoveredElRef.current = match;
    const box: HighlightBox = {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      breadcrumb: safe.breadcrumb,
      dimsLabel: `${Math.round(rect.width)} × ${Math.round(rect.height)} px`,
      depthIndex,
      maxDepth,
      flipTooltipBelow: rect.top < 44,
      alignTooltipRight: rect.left > window.innerWidth - 280,
    };
    setHighlight(box);
    return box;
  };

  const stepHierarchyDepth = (delta: 1 | -1): void => {
    const levels = hierarchyRef.current;
    if (levels.length === 0) return;
    const nextDepth = Math.max(0, Math.min(levels.length - 1, depthIndexRef.current + delta));
    if (nextDepth === depthIndexRef.current && hoveredElRef.current) return;
    depthIndexRef.current = nextDepth;
    const nextEl = levels[nextDepth];
    if (!nextEl) return;
    applyHighlightForElement(nextEl, nextDepth, levels.length - 1);

    if (pendingTouchRef.current) {
      const safe = extractFineTargetFromElement(
        nextEl,
        contextMeta.fallbackScreen,
        pendingTouchRef.current.clickCoords,
      );
      if (safe) {
        const updated: PendingTouchTarget = {
          element: nextEl,
          target: safe,
          ...(pendingTouchRef.current.clickCoords
            ? { clickCoords: pendingTouchRef.current.clickCoords }
            : {}),
        };
        pendingTouchRef.current = updated;
        setPendingTouchTarget(updated);
      }
    }
  };

  const finalizeSelectionWithCapture = async (
    targetEl: Element | null,
    target: FeedbackTarget,
    clickCoords?: { clientX: number; clientY: number },
  ): Promise<void> => {
    if (captureInFlightRef.current) return;
    captureInFlightRef.current = true;
    setCapturingScreenshot(true);
    setHighlight(null);
    pendingTouchRef.current = null;
    setPendingTouchTarget(null);
    setSelectedTarget(target);
    setValidationError(null);
    setZoomedCapture(false);

    try {
      await nextAnimationFrame();
      const shot = await captureContextScreenshot({
        targetElement: targetEl,
        target,
        ...(clickCoords ? { clickCoords } : {}),
        contextMeta,
      });
      setCapturedScreenshot(shot);
      setIncludeScreenshot(Boolean(shot));
    } finally {
      setCapturingScreenshot(false);
      captureInFlightRef.current = false;
      onChangeMode('form');
    }
  };

  useEffect(() => {
    if (mode !== 'selecting') {
      hoveredElRef.current = null;
      leafElRef.current = null;
      hierarchyRef.current = [];
      depthIndexRef.current = 0;
      wasTouchRef.current = false;
      pendingTouchRef.current = null;
      setPendingTouchTarget(null);
      setHighlight(null);
      return;
    }

    const updateHighlightFromTarget = (rawTarget: EventTarget | null): void => {
      if (captureInFlightRef.current) return;
      if (!(rawTarget instanceof Element)) {
        hoveredElRef.current = null;
        leafElRef.current = null;
        hierarchyRef.current = [];
        depthIndexRef.current = 0;
        setHighlight(null);
        return;
      }
      if (rawTarget.closest('[data-myrte-feedback-ui="true"]')) {
        return;
      }

      const levels = resolveFineTargetHierarchy(rawTarget);
      if (levels.length === 0) {
        hoveredElRef.current = null;
        leafElRef.current = null;
        hierarchyRef.current = [];
        depthIndexRef.current = 0;
        setHighlight(null);
        return;
      }

      const leaf = levels[0]!;
      if (leaf !== leafElRef.current) {
        leafElRef.current = leaf;
        hierarchyRef.current = levels;
        depthIndexRef.current = 0;
      } else {
        hierarchyRef.current = levels;
        depthIndexRef.current = Math.min(depthIndexRef.current, levels.length - 1);
      }

      const activeEl = levels[depthIndexRef.current] ?? leaf;
      const safe = extractFineTargetFromElement(activeEl, contextMeta.fallbackScreen);
      if (!safe) {
        hoveredElRef.current = null;
        setHighlight(null);
        return;
      }

      const rect = activeEl.getBoundingClientRect();
      hoveredElRef.current = activeEl;
      setHighlight({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        breadcrumb: safe.breadcrumb,
        dimsLabel: `${Math.round(rect.width)} × ${Math.round(rect.height)} px`,
        depthIndex: depthIndexRef.current,
        maxDepth: levels.length - 1,
        flipTooltipBelow: rect.top < 44,
        alignTooltipRight: rect.left > window.innerWidth - 280,
      });
    };

    const handleMouseMove = (event: MouseEvent): void => {
      if (Date.now() - lastTouchTimeRef.current > 800) {
        wasTouchRef.current = false;
      }
      updateHighlightFromTarget(event.target);
    };

    const handleFocusIn = (event: FocusEvent): void => {
      updateHighlightFromTarget(event.target);
    };

    const handleTouchStart = (event: TouchEvent): void => {
      wasTouchRef.current = true;
      lastTouchTimeRef.current = Date.now();
      updateHighlightFromTarget(event.target);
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

      if (captureInFlightRef.current) return;

      const el = event.target instanceof Element ? event.target : null;
      const levels = el ? resolveFineTargetHierarchy(el) : [];
      const activeEl =
        levels.length > 0
          ? (levels[Math.min(depthIndexRef.current, levels.length - 1)] ?? levels[0]!)
          : hoveredElRef.current;

      const clickCoords =
        event.clientX > 0 || event.clientY > 0
          ? { clientX: event.clientX, clientY: event.clientY }
          : undefined;

      const resolvedTarget = extractFineTargetFromElement(
        activeEl ?? el,
        contextMeta.fallbackScreen,
        clickCoords,
      ) ?? {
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
          ((activeEl !== null && currentPending.element === activeEl) ||
            (activeEl === null &&
              currentPending.element === null &&
              currentPending.target.breadcrumb === resolvedTarget.breadcrumb));

        if (!isSameTarget) {
          if (levels.length > 0) {
            hierarchyRef.current = levels;
            leafElRef.current = levels[0]!;
          }
          const nextPending: PendingTouchTarget = {
            element: activeEl ?? null,
            target: resolvedTarget,
            ...(clickCoords ? { clickCoords } : {}),
          };
          pendingTouchRef.current = nextPending;
          setPendingTouchTarget(nextPending);
          updateHighlightFromTarget(event.target);
          return;
        }
      }

      void finalizeSelectionWithCapture(activeEl ?? el, resolvedTarget, clickCoords);
    };

    const handleKeyDownCapture = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onChangeMode('idle');
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        const levels = hierarchyRef.current;
        if (levels.length > 0) {
          const nextDepth = Math.min(levels.length - 1, depthIndexRef.current + 1);
          depthIndexRef.current = nextDepth;
          const nextEl = levels[nextDepth];
          if (nextEl) {
            const safe = extractFineTargetFromElement(nextEl, contextMeta.fallbackScreen);
            if (safe) {
              const rect = nextEl.getBoundingClientRect();
              hoveredElRef.current = nextEl;
              setHighlight({
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                breadcrumb: safe.breadcrumb,
                dimsLabel: `${Math.round(rect.width)} × ${Math.round(rect.height)} px`,
                depthIndex: nextDepth,
                maxDepth: levels.length - 1,
                flipTooltipBelow: rect.top < 44,
                alignTooltipRight: rect.left > window.innerWidth - 280,
              });
            }
          }
        }
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        const levels = hierarchyRef.current;
        if (levels.length > 0) {
          const nextDepth = Math.max(0, depthIndexRef.current - 1);
          depthIndexRef.current = nextDepth;
          const nextEl = levels[nextDepth];
          if (nextEl) {
            const safe = extractFineTargetFromElement(nextEl, contextMeta.fallbackScreen);
            if (safe) {
              const rect = nextEl.getBoundingClientRect();
              hoveredElRef.current = nextEl;
              setHighlight({
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                breadcrumb: safe.breadcrumb,
                dimsLabel: `${Math.round(rect.width)} × ${Math.round(rect.height)} px`,
                depthIndex: nextDepth,
                maxDepth: levels.length - 1,
                flipTooltipBelow: rect.top < 44,
                alignTooltipRight: rect.left > window.innerWidth - 280,
              });
            }
          }
        }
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
        const el = hoveredElRef.current ?? (event.target instanceof Element ? event.target : null);
        const resolved = extractFineTargetFromElement(el, contextMeta.fallbackScreen) ?? {
          screen: contextMeta.fallbackScreen,
          type: 'zone',
          label: 'Zone générale de l’écran',
          breadcrumb: `${contextMeta.fallbackScreen} → Zone générale de l’écran`,
        };
        void finalizeSelectionWithCapture(el, resolved);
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
              dimsLabel: `${Math.round(rect.width)} × ${Math.round(rect.height)} px`,
              flipTooltipBelow: rect.top < 44,
              alignTooltipRight: rect.left > window.innerWidth - 280,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, contextMeta]);

  const hasUnsavedInput =
    mode === 'form' &&
    (draft.title.trim().length > 0 ||
      draft.description.trim().length > 0 ||
      draft.details.trim().length > 0);

  useEffect(() => {
    if (mode !== 'form' && mode !== 'preview' && mode !== 'sent' && mode !== 'history') {
      return;
    }
    const handleEsc = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (hasUnsavedInput) {
          setConfirmDiscard(true);
          return;
        }
        if (mode === 'sent') {
          setDraft(createEmptyDraft('bug', loadTesterName()));
          setSelectedTarget(null);
        }
        setConfirmDiscard(false);
        onChangeMode('idle');
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [hasUnsavedInput, mode, onChangeMode]);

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
    setCapturedScreenshot(null);
    setZoomedCapture(false);
    setConfirmDiscard(false);
    onChangeMode('idle');
  };

  const requestClose = (): void => {
    if (hasUnsavedInput) {
      setConfirmDiscard(true);
      return;
    }
    resetAndClose();
  };

  const handleChooseNoSpecificElement = (): void => {
    const generalTarget: FeedbackTarget = {
      screen: contextMeta.fallbackScreen,
      type: 'general',
      label: 'Retour général (aucun élément précis)',
      breadcrumb: `${contextMeta.fallbackScreen} → Retour général (écran complet)`,
    };
    void finalizeSelectionWithCapture(null, generalTarget);
  };

  const handleConfirmTouchTarget = (): void => {
    if (!pendingTouchTarget) return;
    void finalizeSelectionWithCapture(
      pendingTouchTarget.element,
      pendingTouchTarget.target,
      pendingTouchTarget.clickCoords,
    );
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

    const record = await submitFeedbackDraft(
      draft,
      selectedTarget,
      contextMeta,
      capturedScreenshot,
      includeScreenshot,
    );

    onRecordSubmitted(record);
    setLastSubmitted(record);
    setSubmitting(false);
    setDraft(createEmptyDraft('bug', loadTesterName()));
    setSelectedTarget(null);
    setShowDetails(false);
    setCapturedScreenshot(null);
    setZoomedCapture(false);
    onChangeMode('sent');
  };

  if (mode === 'selecting') {
    const selectingOverlay = (
      <div ref={rootOverlayRef} className="proto-feedback-layer" data-myrte-feedback-ui="true">
        <div className="proto-picker-frame" aria-hidden="true" />
        {highlight ? (
          <div
            className="proto-picker-highlight"
            style={{
              top: `${Math.max(4, highlight.top)}px`,
              left: `${Math.max(4, highlight.left)}px`,
              width: `${Math.max(16, highlight.width)}px`,
              height: `${Math.max(16, highlight.height)}px`,
            }}
            aria-hidden="true"
          >
            <div
              className={`proto-picker-tooltip ${highlight.flipTooltipBelow ? 'proto-picker-tooltip--below' : ''} ${highlight.alignTooltipRight ? 'proto-picker-tooltip--right' : ''}`.trim()}
            >
              <span>{highlight.breadcrumb}</span>
              <span className="proto-picker-dims">{highlight.dimsLabel}</span>
            </div>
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
                {capturingScreenshot
                  ? 'Capture contextuelle en cours…'
                  : pendingTouchTarget
                    ? pendingTouchTarget.target.breadcrumb
                    : highlight
                      ? highlight.breadcrumb
                      : 'Pointez l’élément exact à signaler'}
              </strong>
              <span className="proto-picker-banner__sub">
                {pendingTouchTarget
                  ? 'Utilisez ↑/↓ pour ajuster la finesse puis touchez « Choisir cet élément ».'
                  : highlight && highlight.maxDepth > 0
                    ? `${highlight.dimsLabel} · Niveau ${highlight.depthIndex + 1}/${highlight.maxDepth + 1} (↑ élargir · ↓ affiner)`
                    : 'Mode sélection actif : cliquez sur un bloc ou choisissez « Écran entier ».'}
              </span>
            </div>
          </div>
          <div className="proto-picker-banner__actions">
            {highlight && highlight.maxDepth > 0 ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={highlight.depthIndex === 0}
                  onClick={() => stepHierarchyDepth(-1)}
                >
                  ↓ Affiner
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={highlight.depthIndex >= highlight.maxDepth}
                  onClick={() => stepHierarchyDepth(1)}
                >
                  ↑ Élargir
                </Button>
              </>
            ) : null}
            {pendingTouchTarget ? (
              <Button variant="primary" size="sm" onClick={handleConfirmTouchTarget}>
                Choisir cet élément
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              disabled={capturingScreenshot}
              onClick={handleChooseNoSpecificElement}
            >
              Écran entier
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
      </div>
    );
    return typeof document !== 'undefined'
      ? createPortal(selectingOverlay, openDialogEl ?? document.body)
      : selectingOverlay;
  }

  const previewFields = buildNetlifyPayloadFields(draft, selectedTarget, contextMeta, {
    screenshotIncluded: Boolean(includeScreenshot && capturedScreenshot),
  });

  const modalOverlay = (
    <div ref={rootOverlayRef} className="proto-modal-backdrop" data-myrte-feedback-ui="true">
      <button
        type="button"
        className="proto-modal-scrim"
        tabIndex={-1}
        aria-label="Fermer l’arrière-plan de la fenêtre Bug ou idée"
        onClick={requestClose}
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
                onClick={requestClose}
              >
                Fermer
              </Button>
            </div>
          </div>

          {confirmDiscard ? (
            <div className="proto-callout proto-callout--warning" role="alert">
              <div className="proto-inline-between">
                <strong>Abandonner la saisie en cours ?</strong>
                <div className="proto-actions-row">
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDiscard(false)}>
                    Continuer
                  </Button>
                  <Button variant="danger" size="sm" onClick={resetAndClose}>
                    Abandonner
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          {mode === 'form' ? (
            <div className="proto-modal-body">
              <div className="proto-target-box">
                <div className="proto-target-box__info">
                  <span className="proto-target-box__kicker">Élément ciblé avec précision</span>
                  <strong className="proto-target-box__crumb">
                    {selectedTarget
                      ? selectedTarget.breadcrumb
                      : `${contextMeta.fallbackScreen} → Retour général (aucun élément précis)`}
                  </strong>
                  {selectedTarget?.rect || selectedTarget?.selectorHint ? (
                    <div className="proto-target-meta">
                      {selectedTarget.rect ? (
                        <span className="proto-target-meta__pill">
                          {formatTargetRect(selectedTarget.rect)}
                        </span>
                      ) : null}
                      {selectedTarget.clickPoint ? (
                        <span className="proto-target-meta__pill">
                          Clic {formatClickPoint(selectedTarget.clickPoint)}
                        </span>
                      ) : null}
                      {selectedTarget.selectorHint ? (
                        <code className="proto-target-meta__code">
                          {selectedTarget.selectorHint}
                        </code>
                      ) : null}
                    </div>
                  ) : null}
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

              {capturedScreenshot ? (
                <div className="proto-capture-card">
                  <div className="proto-capture-card__head">
                    <div className="proto-inline-label">
                      <span className="proto-target-box__kicker">
                        Capture contextuelle ({capturedScreenshot.width}×{capturedScreenshot.height}
                        )
                      </span>
                    </div>
                    <div className="proto-actions-row">
                      <label className="proto-capture-toggle">
                        <input
                          type="checkbox"
                          checked={includeScreenshot}
                          onChange={(e) => setIncludeScreenshot(e.target.checked)}
                        />
                        <span>Inclure</span>
                      </label>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<DownloadIcon size={14} />}
                        onClick={() =>
                          triggerCaptureDownload(
                            'myrte-capture-contexte.png',
                            capturedScreenshot.dataUrl,
                          )
                        }
                      >
                        Enregistrer
                      </Button>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="proto-capture-preview-btn"
                    onClick={() => setZoomedCapture((prev) => !prev)}
                    aria-label={
                      zoomedCapture ? 'Réduire l’aperçu de capture' : 'Agrandir la capture'
                    }
                  >
                    <img
                      src={capturedScreenshot.dataUrl}
                      alt="Capture contextuelle de l’écran avec l’élément ciblé"
                      width={640}
                      height={360}
                      className={`proto-capture-img ${zoomedCapture ? 'proto-capture-img--zoomed' : ''}`.trim()}
                    />
                  </button>
                </div>
              ) : null}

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
                            ? 'Ex. : Sur mobile, je clique sur Plan de secours puis…'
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
                {includeScreenshot && capturedScreenshot ? (
                  <div className="proto-mt-2">
                    <img
                      src={capturedScreenshot.dataUrl}
                      alt="Capture contextuelle incluse au signalement"
                      width={640}
                      height={360}
                      className="proto-capture-img"
                    />
                  </div>
                ) : null}
              </Card>

              <div className="proto-privacy-box">
                <div className="proto-inline-label">
                  <ShieldCheckIcon size={16} />
                  <strong>Contexte technique transmis (Privacy by Design)</strong>
                </div>
                <p className="proto-card-text">
                  Aucune donnée personnelle saisie dans l’application (champs textes masqués dans la
                  capture, pas d’e-mail) n’est capturée. Repères structurels envoyés :
                </p>
                <dl className="proto-meta-grid">
                  <div>
                    <dt>Écran</dt>
                    <dd>{previewFields.target_screen}</dd>
                  </div>
                  <div>
                    <dt>Libellé ciblé</dt>
                    <dd>{previewFields.target_label}</dd>
                  </div>
                  <div>
                    <dt>Zone &amp; dimensions</dt>
                    <dd>{previewFields.target_rect || 'Écran complet'}</dd>
                  </div>
                  <div>
                    <dt>Capture contextuelle</dt>
                    <dd>{previewFields.screenshot_included}</dd>
                  </div>
                  <div>
                    <dt>Format / Thème</dt>
                    <dd>
                      {previewFields.viewport_mode} · {previewFields.theme}
                    </dd>
                  </div>
                  <div>
                    <dt>Profil / Testeur</dt>
                    <dd>
                      {previewFields.persona} · {previewFields.tester_name || 'Anonyme'}
                    </dd>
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
                  {submitting ? 'Envoi en cours…' : 'Confirmer et envoyer'}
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
                      : lastSubmitted.deliveryStatus === 'local-file'
                        ? 'Enregistré en local dans .local-feedback/retours.md !'
                        : 'Merci ! Votre retour est enregistré dans ce navigateur.'}
                  </strong>
                </div>
                <p className="proto-card-text proto-mt-2">
                  {lastSubmitted.deliveryStatus === 'netlify'
                    ? 'L’équipe le recevra dans le tableau Netlify Forms (myrte-feedback). Une copie reste également consultable dans votre navigateur.'
                    : lastSubmitted.deliveryStatus === 'local-file'
                      ? 'Le fichier Markdown + captures ont été écrits automatiquement sur votre disque (.local-feedback/retours.md) pour les relire ou me les envoyer en 1 phrase.'
                      : 'En aperçu hors serveur, votre retour est sauvegardé dans ce navigateur et exportable en ZIP ou Markdown ci-dessous.'}
                </p>
                <p className="proto-card-text proto-mt-2">
                  <strong>Référence :</strong> {lastSubmitted.target_breadcrumb}
                </p>
                {lastSubmitted.target_rect ? (
                  <p className="proto-card-text">
                    <strong>Repère :</strong> {lastSubmitted.target_rect}
                  </p>
                ) : null}
              </Card>

              <div className="proto-modal-footer proto-modal-footer--wrap">
                <div className="proto-actions-row">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<CopyIcon size={15} />}
                    onClick={async () => {
                      const ok = await copyTextSafe(formatFeedbackMarkdown(lastSubmitted));
                      if (ok) setCopiedId(lastSubmitted.id);
                    }}
                  >
                    {copiedId === lastSubmitted.id ? 'Copié !' : 'Copier Markdown'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onChangeMode('history')}>
                    Mes retours ({history.length})
                  </Button>
                </div>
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
                        <StatusBadge
                          tone={
                            item.deliveryStatus === 'netlify' ||
                            item.deliveryStatus === 'local-file'
                              ? 'success'
                              : 'info'
                          }
                        >
                          {item.deliveryStatus === 'netlify'
                            ? 'Netlify Forms'
                            : item.deliveryStatus === 'local-file'
                              ? 'Fichier local'
                              : 'Navigateur'}
                        </StatusBadge>
                      </div>
                      <div className="proto-history-meta">
                        {item.target_breadcrumb}
                        {item.target_rect ? ` · ${item.target_rect}` : ''}
                        {item.tester_name ? ` · Par ${item.tester_name}` : ''}
                      </div>
                      <p className="proto-card-text">{item.description}</p>
                      <div className="proto-actions-row proto-mt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<CopyIcon size={13} />}
                          onClick={async () => {
                            const ok = await copyTextSafe(formatFeedbackMarkdown(item));
                            if (ok) setCopiedId(item.id);
                          }}
                        >
                          {copiedId === item.id ? 'Copié !' : 'Copier (.md)'}
                        </Button>
                        {item.screenshot_data_url ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<DownloadIcon size={13} />}
                            onClick={() =>
                              triggerCaptureDownload(
                                `${item.id}-capture.png`,
                                item.screenshot_data_url!,
                              )
                            }
                          >
                            Capture
                          </Button>
                        ) : null}
                      </div>
                      {item.screenshot_data_url ? (
                        <div className="proto-history-capture">
                          <img
                            src={item.screenshot_data_url}
                            alt={`Capture de ${item.title}`}
                            width={320}
                            height={180}
                            loading="lazy"
                            className="proto-history-thumb"
                          />
                        </div>
                      ) : null}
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
                    onClick={() => {
                      const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
                      triggerBlobDownload(
                        `retours-myrte-${stamp}.zip`,
                        buildFeedbackZipBlob(history),
                      );
                    }}
                  >
                    Exporter (.zip)
                  </Button>
                  <Button
                    variant="ghost"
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
                    JSON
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
                    setCapturedScreenshot(null);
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

  return typeof document !== 'undefined'
    ? createPortal(modalOverlay, openDialogEl ?? document.body)
    : modalOverlay;
}
