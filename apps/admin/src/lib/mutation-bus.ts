import { useEffect, useRef } from 'react';

export type MutationResult = { ok: true } | { ok: false; error: unknown };
type Listener = (result: MutationResult) => void;

const listeners = new Map<string, Set<Listener>>();

/**
 * Les actions « Annuler » se terminent après 5 s, parfois quand la page d'origine est déjà
 * fermée. Le résultat passe par ce canal : la page actuellement affichée recharge ses données
 * ou montre l'erreur, au lieu de s'appuyer sur un composant démonté.
 */
export function announceMutation(topic: string, result: MutationResult): void {
  listeners.get(topic)?.forEach((listener) => listener(result));
}

export function useMutationListener(topic: string, onResult: Listener): void {
  const latest = useRef(onResult);
  latest.current = onResult;
  useEffect(() => {
    const set = listeners.get(topic) ?? new Set<Listener>();
    const listener: Listener = (r) => latest.current(r);
    set.add(listener);
    listeners.set(topic, set);
    return () => {
      set.delete(listener);
    };
  }, [topic]);
}
