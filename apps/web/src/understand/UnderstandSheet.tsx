import { Sheet } from '@myrte/ui';
import { useState } from 'react';
import { guidesFor, type GuideId } from './guides';
import '../sheets/sheets.css';

/** « Comprendre » : une fiche à la fois, ouverte à la demande, sans quitter l'écran en cours. */
export function UnderstandSheet({
  open,
  onClose,
  activityLabel,
}: {
  open: boolean;
  onClose: () => void;
  activityLabel: string | null;
}) {
  const guides = guidesFor(activityLabel);
  const [chosen, setChosen] = useState<GuideId | null>(null);
  const guide = guides.find((item) => item.id === chosen) ?? guides[0]!;
  return (
    <Sheet open={open} onClose={onClose} kicker="Le saviez-vous ?" title={guide.title}>
      <div className="sheet-chips" role="group" aria-label="Choisir une fiche">
        {guides.map((item) => (
          <button
            key={item.id}
            type="button"
            className="chip"
            aria-pressed={item.id === guide.id}
            onClick={() => setChosen(item.id)}
          >
            {item.chip}
          </button>
        ))}
      </div>
      <div className="sheet-guide" aria-live="polite">
        <p className="muted small">Pour : {guide.sport}</p>
        <p className="sheet-goal">{guide.goal}</p>
        <dl>
          <dt>Le repère</dt>
          <dd>{guide.cue}</dd>
          <dt>Pourquoi c’est utile</dt>
          <dd>{guide.why}</dd>
          <dt>En pratique</dt>
          <dd>{guide.tip}</dd>
        </dl>
      </div>
      <p className="muted small">
        Repères généraux, à adapter à vous. Ce n’est pas un avis médical.
      </p>
    </Sheet>
  );
}
