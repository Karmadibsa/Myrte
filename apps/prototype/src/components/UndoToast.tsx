import { useEffect, useRef, useState, type FocusEvent, type JSX } from 'react';
import { Button, RotateCcwIcon, XIcon } from '@myrte/ui';

export interface UndoToastItem {
  id: number;
  message: string;
}

export interface UndoToastProps {
  toast: UndoToastItem | null;
  durationMs?: number;
  onUndo: () => void;
  onDismiss: () => void;
}

/**
 * Bandeau non bloquant « Annuler » (droit à l'erreur sur actions réversibles).
 * Se met en pause au survol et au focus clavier pour préserver la maîtrise du temps.
 */
export function UndoToast({
  toast,
  durationMs = 6000,
  onUndo,
  onDismiss,
}: UndoToastProps): JSX.Element {
  const [paused, setPaused] = useState(false);
  const remainingMsRef = useRef<number>(durationMs);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    remainingMsRef.current = durationMs;
    setPaused(false);
  }, [toast?.id, durationMs]);

  useEffect(() => {
    if (!toast || paused) return undefined;

    startedAtRef.current = Date.now();
    const waitMs = Math.max(200, remainingMsRef.current);
    const timer = window.setTimeout(() => {
      onDismiss();
    }, waitMs);

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAtRef.current;
      remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
    };
  }, [toast, paused, onDismiss]);

  const handleBlurCapture = (event: FocusEvent<HTMLDivElement>): void => {
    const nextFocused = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(nextFocused)) {
      setPaused(false);
    }
  };

  return (
    <div className="proto-toast-region" role="status" aria-live="polite" aria-atomic="true">
      {toast ? (
        <div
          key={toast.id}
          className={`proto-undo-toast ${paused ? 'proto-undo-toast--paused' : ''}`.trim()}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={handleBlurCapture}
        >
          <div className="proto-undo-toast__main">
            <RotateCcwIcon size={15} />
            <span className="proto-undo-toast__msg">{toast.message}</span>
          </div>
          <div className="proto-undo-toast__actions">
            <Button type="button" variant="primary" size="sm" onClick={onUndo}>
              Annuler
            </Button>
            <button
              type="button"
              className="proto-icon-btn proto-icon-btn--quiet"
              aria-label="Fermer la notification"
              onClick={onDismiss}
            >
              <XIcon size={14} />
            </button>
          </div>
          <div
            className="proto-undo-toast__bar"
            style={{ animationDuration: `${durationMs}ms` }}
            aria-hidden="true"
          />
        </div>
      ) : null}
    </div>
  );
}
