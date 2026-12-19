import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
} from 'react';
import { usePresence } from './primitives';

export type UndoRequest = {
  /** Phrase affichée : ce qui vient d'être fait (« Tag « genou » retiré »). */
  message: string;
  /** Exécutée au bout du délai, ou tout de suite si une autre demande arrive ou si la page se ferme. */
  commit: () => void | Promise<void>;
  /** Appelée si la personne annule. */
  onUndo?: () => void;
  /** Délai en millisecondes (5 s par défaut). */
  ms?: number;
};

type Pending = UndoRequest & { id: number; remaining: number };

const UndoContext = createContext<((request: UndoRequest) => void) | null>(null);

/**
 * Droit à l'erreur : l'action est montrée comme faite, puis 5 secondes pour annuler, sans modale.
 * Le minuteur se met en pause au survol et au focus du bouton. La demande est toujours menée à
 * son terme : si une autre arrive ou si la page se ferme, elle est validée tout de suite.
 */
export function UndoProvider({ children }: { children: ReactNode }): JSX.Element {
  const [pending, setPending] = useState<Pending | null>(null);
  const [paused, setPaused] = useState(false);
  const pendingRef = useRef<Pending | null>(null);
  const counter = useRef(0);
  const presence = usePresence(pending !== null, 200);
  const lastMessage = useRef('');
  if (pending) lastMessage.current = pending.message;

  const flush = useCallback(() => {
    const current = pendingRef.current;
    if (!current) return;
    pendingRef.current = null;
    setPending(null);
    void current.commit();
  }, []);

  const request = useCallback(
    (next: UndoRequest) => {
      flush();
      counter.current += 1;
      const entry: Pending = { ...next, id: counter.current, remaining: next.ms ?? 5000 };
      pendingRef.current = entry;
      setPaused(false);
      setPending(entry);
    },
    [flush],
  );

  // Décompte (en pause au survol et au focus).
  useEffect(() => {
    if (!pending || paused) return;
    const started = performance.now();
    const left = pending.remaining;
    const timer = window.setTimeout(flush, left);
    return () => {
      window.clearTimeout(timer);
      const entry = pendingRef.current;
      if (entry && entry.id === pending.id) {
        entry.remaining = Math.max(0, left - (performance.now() - started));
      }
    };
  }, [pending, paused, flush]);

  // Fermer ou quitter la page valide l'action : la personne l'avait voulue.
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  const undo = useCallback(() => {
    const current = pendingRef.current;
    if (!current) return;
    pendingRef.current = null;
    setPending(null);
    current.onUndo?.();
  }, []);

  const api = useMemo(() => request, [request]);

  return (
    <UndoContext.Provider value={api}>
      {children}
      <div className="m-undo-region" aria-live="polite" aria-atomic="true">
        {presence.mounted ? (
          <div
            className="m-undo"
            data-presence={presence.state}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <span className="m-undo-text">{pending?.message ?? lastMessage.current}</span>
            <button type="button" className="m-undo-btn" onClick={undo}>
              Annuler
            </button>
            {pending ? (
              <span
                key={pending.id}
                className="m-undo-bar"
                aria-hidden="true"
                style={{
                  animationDuration: `${pending.remaining}ms`,
                  animationPlayState: paused ? 'paused' : 'running',
                }}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </UndoContext.Provider>
  );
}

/** Demande un message « Annuler » de 5 s autour d'une action réversible. */
export function useUndo(): (request: UndoRequest) => void {
  const context = useContext(UndoContext);
  if (!context) {
    // Sans fournisseur : l'action est validée tout de suite, rien n'est perdu.
    return (request) => void request.commit();
  }
  return context;
}
