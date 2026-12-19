/* Tiroir « Partager » : aperçu de la carte, format (story ou carré pour Strava), thème, prénom
   facultatif, puis téléchargement du PNG ou partage natif quand le téléphone sait le faire. */
import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ActionButton, FormGroup, SegmentedControl, Sheet, ShareIcon, Toggle } from '@myrte/ui';
import { CIRCLE_MEMBERS } from '../data/cercle-axel-seed';
import { useMyrte } from '../app/model';
import { cardToBlob, renderShareCard } from './render-card';
import {
  FORMAT_SIZE,
  shareFileName,
  type ShareCardModel,
  type ShareFormat,
  type ShareTheme,
} from './share-card';

const FORMATS = [
  { id: 'story', label: 'Story 9:16' },
  { id: 'square', label: 'Carré 1:1' },
] as const;
const THEMES = [
  { id: 'violet', label: 'Violet' },
  { id: 'light', label: 'Clair' },
] as const;

export function ShareSheet({
  open,
  onClose,
  card,
}: {
  open: boolean;
  onClose: () => void;
  card: ShareCardModel;
}): JSX.Element | null {
  const { persona, toast, emit, nm } = useMyrte();
  const [format, setFormat] = useState<ShareFormat>('story');
  const [theme, setTheme] = useState<ShareTheme>('violet');
  const [showName, setShowName] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const firstName = useMemo(() => {
    return nm(CIRCLE_MEMBERS.find((m) => m.id === persona)?.name.split(' ')[0] ?? '');
  }, [persona, nm]);

  useEffect(() => {
    if (!open || !canvas.current) return undefined;
    const el = canvas.current;
    const draw = (): void =>
      renderShareCard(el, card, {
        format,
        theme,
        ...(showName && firstName ? { name: firstName } : {}),
      });
    draw();
    /* Les polices de l'appli peuvent arriver après le premier dessin. */
    let live = true;
    void document.fonts?.ready.then(() => live && draw());
    return () => {
      live = false;
    };
  }, [open, card, format, theme, showName, firstName]);

  const file = async (): Promise<File> => {
    if (!canvas.current) throw new Error('canvas');
    const blob = await cardToBlob(canvas.current);
    return new File([blob], shareFileName(card, format), { type: 'image/png' });
  };

  const download = async (): Promise<void> => {
    setBusy(true);
    try {
      const f = await file();
      const url = URL.createObjectURL(f);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      emit('share.exported', `${card.kind} ${format}`);
      toast('Image téléchargée.');
    } catch {
      toast('L’image n’a pas pu être créée. Réessaie.');
    } finally {
      setBusy(false);
    }
  };

  const nativeShare = async (): Promise<void> => {
    setBusy(true);
    try {
      const f = await file();
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: 'Myrte' });
        emit('share.exported', `${card.kind} ${format} natif`);
      } else toast('Ce navigateur ne peut pas partager l’image : télécharge-la.');
    } catch {
      /* Partage annulé par la personne : rien à signaler. */
    } finally {
      setBusy(false);
    }
  };

  const { w, h } = FORMAT_SIZE[format];
  const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker="Partager"
      title={
        card.kind === 'session' ? 'Ma séance' : card.kind === 'week' ? 'Ma semaine' : 'Mon mois'
      }
      wide
      footer={
        <div className="share-actions">
          <ActionButton variant="primary" size="l" disabled={busy} onClick={() => void download()}>
            Télécharger l’image
          </ActionButton>
          {canNative ? (
            <ActionButton
              variant="secondary"
              size="l"
              disabled={busy}
              onClick={() => void nativeShare()}
            >
              Partager…
            </ActionButton>
          ) : null}
        </div>
      }
    >
      <div className={`share-preview is-${format}`}>
        <canvas
          ref={canvas}
          aria-label={`Aperçu de la carte à partager, ${w} sur ${h} pixels`}
          role="img"
        />
      </div>
      <SegmentedControl
        label="Format de l’image"
        options={FORMATS}
        value={format}
        onChange={setFormat}
      />
      <SegmentedControl
        label="Couleurs de l’image"
        options={THEMES}
        value={theme}
        onChange={setTheme}
      />
      <FormGroup footer="L’image ne montre ni lieu, ni trace GPS, ni ressenti. Tu choisis ce qui est visible.">
        <Toggle
          label="Afficher mon prénom"
          {...(firstName ? { hint: `Sur l’image : « ${firstName} »` } : {})}
          checked={showName}
          onChange={setShowName}
        />
      </FormGroup>
      <p className="small muted">
        Pour Strava : télécharge l’image, puis ajoute-la à ton activité depuis l’application Strava.
        Pour une story : choisis le format 9:16.
      </p>
    </Sheet>
  );
}

/** Bouton « Partager » + son tiroir ; la carte n'est construite qu'à l'ouverture. */
export function ShareButton({
  build,
  label = 'Partager',
  className = 'link',
}: {
  build: () => ShareCardModel;
  label?: string;
  className?: string;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const { emit } = useMyrte();
  const card = useMemo(() => (open ? build() : null), [open, build]);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          emit('share.opened');
          setOpen(true);
        }}
      >
        <ShareIcon className="ic" size={16} /> {label}
      </button>
      {card ? <ShareSheet open onClose={() => setOpen(false)} card={card} /> : null}
    </>
  );
}
