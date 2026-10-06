import { useEffect, useRef, useState } from 'react';

export function PwaUpdatePrompt() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let active = true;
    let registration: ServiceWorkerRegistration | null = null;

    const inspect = (candidate: ServiceWorkerRegistration) => {
      registration = candidate;
      if (active && candidate.waiting && navigator.serviceWorker.controller) setWaiting(candidate.waiting);
    };

    void navigator.serviceWorker.ready.then((candidate) => {
      if (!active) return;
      inspect(candidate);
      candidate.addEventListener('updatefound', () => {
        const installing = candidate.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && candidate.waiting && navigator.serviceWorker.controller) {
            setWaiting(candidate.waiting);
          }
        });
      });
    });

    const onControllerChange = () => {
      if (reloadingRef.current) window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    return () => {
      active = false;
      registration = null;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  if (!waiting) return null;
  return <aside aria-live="polite" aria-label="Mise à jour de Myrte">
    <p>Une nouvelle version de Myrte est disponible. Rien ne sera rechargé automatiquement pendant votre saisie.</p>
    <button type="button" onClick={() => {
      reloadingRef.current = true;
      waiting.postMessage({ type: 'SKIP_WAITING' });
    }}>Installer la mise à jour maintenant</button>{' '}
    <button type="button" onClick={() => setWaiting(null)}>Plus tard</button>
  </aside>;
}
