import { createPost, removeStoredPostPhoto, uploadPostPhoto } from '@myrte/database';
import { buildPostPhotoPath } from '@myrte/domain';
import { SegmentedControl, Sheet } from '@myrte/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { compressPhoto } from '../circle-feed/photo';
import type { HistoryRow } from '../history/read-contract';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';
import { cardToBlob, renderShareCard } from './render-card';
import {
  FORMAT_SIZE,
  isShareable,
  monthCard,
  sessionCard,
  shareFileName,
  weekCard,
  type ShareFormat,
  type ShareKind,
  type ShareTheme,
} from './share-card';
import '../sheets/sheets.css';

const KINDS = [
  { id: 'session', label: 'Séance' },
  { id: 'week', label: 'Semaine' },
  { id: 'month', label: '4 semaines' },
] as const;
const FORMATS = [
  { id: 'story', label: 'Story' },
  { id: 'square', label: 'Carré' },
] as const;
const THEMES = [
  { id: 'violet', label: 'Violet' },
  { id: 'light', label: 'Clair' },
] as const;

const NOTHING: Record<ShareKind, string> = {
  session: 'Pas encore de séance faite à partager.',
  week: 'Pas encore de séance faite cette semaine.',
  month: 'Pas encore de séance faite ces quatre dernières semaines.',
};

/** Une image faite sur l'appareil : rien ne part tant que la personne ne l'envoie pas elle-même. */
export function ShareSheet({
  open,
  onClose,
  rows,
  today,
}: {
  open: boolean;
  onClose: () => void;
  rows: readonly HistoryRow[];
  today: string;
}) {
  const { user } = useAuth();
  // Un lundi, la semaine est encore vide : l'aperçu s'ouvre alors sur les quatre semaines.
  const [kind, setKind] = useState<ShareKind>(() => (weekCard(rows, today) ? 'week' : 'month'));
  const [format, setFormat] = useState<ShareFormat>('story');
  const [theme, setTheme] = useState<ShareTheme>('violet');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const card = useMemo(() => {
    if (kind === 'week') return weekCard(rows, today);
    if (kind === 'month') return monthCard(rows, today);
    const latest = rows
      .filter(isShareable)
      .sort((a, b) => b.display_date.localeCompare(a.display_date))[0];
    return latest ? sessionCard(latest) : null;
  }, [kind, rows, today]);

  useEffect(() => {
    if (!open || !card) return;
    let live = true;
    const draw = () => {
      if (live && canvasRef.current)
        renderShareCard(canvasRef.current, card, { format, theme, name: name.trim() });
    };
    draw();
    // Les polices de l'application peuvent arriver après le premier dessin.
    void Promise.all([
      document.fonts.load('800 100px "Barlow Condensed"'),
      document.fonts.load('500 32px Hanken'),
    ]).then(draw, () => undefined);
    return () => {
      live = false;
    };
  }, [open, card, format, theme, name]);

  async function run(action: (file: File) => Promise<string | null>) {
    if (busy || !canvasRef.current) return;
    setBusy(true);
    setStatus(null);
    setError(null);
    try {
      const blob = await cardToBlob(canvasRef.current);
      const file = new File([blob], shareFileName(kind, format), { type: 'image/png' });
      setStatus(await action(file));
    } catch (cause) {
      // Fermer la fenêtre de partage du téléphone n'est pas une erreur.
      if (!(cause instanceof DOMException && cause.name === 'AbortError'))
        setError(publicErrorMessage(cause, 'social'));
    } finally {
      setBusy(false);
    }
  }

  const download = () =>
    run((file) => {
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return Promise.resolve('Image téléchargée.');
    });

  const nativeShare = () =>
    run(async (file) => {
      if (!navigator.canShare?.({ files: [file] }))
        return 'Ce navigateur ne partage pas les images : téléchargez-la.';
      await navigator.share({ files: [file] });
      return null;
    });

  const postToFeed = () =>
    run(async (file) => {
      if (!user) return null;
      const photo = await compressPhoto(file);
      if (!photo) return 'Ce navigateur ne peut pas préparer l’image pour le fil.';
      const path = buildPostPhotoPath(user.id, crypto.randomUUID());
      const upload = await uploadPostPhoto(supabase, path, photo);
      if (upload.error) throw upload.error;
      const post = await createPost(supabase, { body: '', visibility: 'friends', photoPath: path });
      if (post.error) {
        await removeStoredPostPhoto(supabase, path);
        throw post.error;
      }
      return 'Publié dans le fil, visible par vos amis.';
    });

  const { w, h } = FORMAT_SIZE[format];
  const canShare = typeof navigator.share === 'function';
  // Changer l'image efface le message de l'envoi précédent.
  const change =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      setStatus(null);
      setError(null);
      set(value);
    };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Partager en image"
      footer={
        card ? (
          <>
            <button
              type="button"
              className="btn now big"
              disabled={busy}
              onClick={() => void download()}
            >
              Télécharger
            </button>
            {canShare ? (
              <button
                type="button"
                className="btn soft big"
                disabled={busy}
                onClick={() => void nativeShare()}
              >
                Partager…
              </button>
            ) : null}
          </>
        ) : undefined
      }
    >
      <SegmentedControl<ShareKind>
        label="Que partager ?"
        options={KINDS}
        value={kind}
        onChange={change(setKind)}
      />
      {card ? (
        <>
          <div className="share-preview">
            <canvas
              ref={canvasRef}
              width={w}
              height={h}
              role="img"
              aria-label={`Aperçu : ${card.title}, ${card.subtitle}, ${card.stats.map((stat) => `${stat.value} ${stat.label}`).join(', ')}`}
            />
          </div>
          {error ? <p role="alert">{error}</p> : null}
          {status ? <p role="status">{status}</p> : null}
          <div className="share-options">
            <SegmentedControl<ShareFormat>
              label="Format de l’image"
              options={FORMATS}
              value={format}
              onChange={change(setFormat)}
              size="s"
            />
            <SegmentedControl<ShareTheme>
              label="Couleurs de l’image"
              options={THEMES}
              value={theme}
              onChange={change(setTheme)}
              size="s"
            />
          </div>
          <label className="share-name">
            Prénom sur l’image (facultatif)
            <input
              type="text"
              maxLength={30}
              autoComplete="off"
              value={name}
              onChange={(event) => change(setName)(event.target.value)}
            />
          </label>
          <p className="muted small">
            Ni ressenti, ni lieu, ni nom d’ami sur l’image. Les séances annulées n’y sont pas.
          </p>
          <button type="button" className="link" disabled={busy} onClick={() => void postToFeed()}>
            Publier dans le fil de mes amis
          </button>
        </>
      ) : (
        <p className="muted">{NOTHING[kind]}</p>
      )}
    </Sheet>
  );
}
