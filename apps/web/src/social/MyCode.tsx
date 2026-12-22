import { ActionButton, LoadingState, QrCodeIcon } from '@myrte/ui';
import { useEffect, useState } from 'react';
import { appUrl } from '../lib/base-path';

/**
 * Mon code QR : il contient seulement mon identifiant exact. La personne qui le scanne arrive
 * sur le Cercle avec l'identifiant rempli, puis envoie une demande que j'accepte ou non.
 */
export function MyCode({ handle }: { handle: string }) {
  const link = `${appUrl('/cercle')}#ami=${encodeURIComponent(handle)}`;
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState<{ d: string; size: number } | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    // Chargé à l'ouverture : le dessin du code ne pèse pas sur le reste de l'application.
    import('qrcode-generator')
      .then(({ default: qrcode }) => {
        const code = qrcode(0, 'M');
        code.addData(link);
        code.make();
        const size = code.getModuleCount();
        let d = '';
        for (let y = 0; y < size; y += 1)
          for (let x = 0; x < size; x += 1) if (code.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
        if (alive) setPath({ d, size });
      })
      .catch(() => {
        if (alive) setStatus('Le code n’a pas pu être affiché. Le lien fonctionne aussi.');
      });
    return () => {
      alive = false;
    };
  }, [open, link]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Lien copié.');
    } catch {
      setStatus(`Votre lien : ${link}`);
    }
  }

  return (
    <section className="circle-card ak-code" aria-labelledby="my-code-title">
      <h2 id="my-code-title">Mon code QR</h2>
      <p>À montrer après une sortie : la personne le scanne, et vous acceptez sa demande.</p>
      {open && path ? (
        <svg
          className="ak-code-image"
          role="img"
          aria-label={`Code QR de @${handle}`}
          viewBox={`-4 -4 ${path.size + 8} ${path.size + 8}`}
          shapeRendering="crispEdges"
        >
          <path d={path.d} />
        </svg>
      ) : open && !status ? (
        <LoadingState label="Dessin du code…" />
      ) : null}
      <div className="ak-after-actions">
        {open ? null : (
          <ActionButton variant="secondary" onClick={() => setOpen(true)}>
            <QrCodeIcon size={18} />
            Afficher mon code
          </ActionButton>
        )}
        <ActionButton variant="secondary" onClick={() => void copy()}>
          Copier mon lien
        </ActionButton>
      </div>
      {status ? <p role="status">{status}</p> : null}
    </section>
  );
}
