import { useEffect, useRef, useState } from 'react';

export function PwaUpdatePrompt() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    let active = true;
    let registration: ServiceWorkerRegistration | null = null;
    let installing: ServiceWorker | null = null;

    const inspectWaiting = (candidate: ServiceWorkerRegistration) => {
      if (active && candidate.waiting && navigator.serviceWorker.controller) {
        setWaiting(candidate.waiting);
      }
    };

    const onInstallingStateChange = () => {
      if (installing?.state === 'installed' && registration) {
        inspectWaiting(registration);
      }
    };

    const onUpdateFound = () => {
      installing?.removeEventListener('statechange', onInstallingStateChange);
      installing = registration?.installing ?? null;
      installing?.addEventListener('statechange', onInstallingStateChange);
      if (registration) inspectWaiting(registration);
    };

    const onControllerChange = () => {
      if (reloadingRef.current) window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    void navigator.serviceWorker.ready
      .then((candidate) => {
        if (!active) return;
        registration = candidate;
        inspectWaiting(candidate);
        candidate.addEventListener('updatefound', onUpdateFound);
        if (candidate.installing) onUpdateFound();
      })
      .catch(() => {
        // Registration may be unavailable (e.g. private browsing restrictions).
        // PWA updates are optional and must not break the application.
      });

    return () => {
      active = false;
      registration?.removeEventListener('updatefound', onUpdateFound);
      installing?.removeEventListener('statechange', onInstallingStateChange);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  if (!waiting) return null;

  return (
    <aside aria-live="polite" aria-label="Mise à jour de Myrte">
      <p>
        Une nouvelle version de Myrte est disponible. Rien ne sera rechargé automatiquement pendant
        votre saisie.
      </p>
      <button
        type="button"
        onClick={() => {
          reloadingRef.current = true;
          waiting.postMessage({ type: 'SKIP_WAITING' });
        }}
      >
        Installer la mise à jour maintenant
      </button>{' '}
      <button type="button" onClick={() => setWaiting(null)}>
        Plus tard
      </button>
    </aside>
  );
}
