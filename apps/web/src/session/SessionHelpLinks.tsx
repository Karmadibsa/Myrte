import { BatteryLowIcon, BookOpenIcon } from '@myrte/ui';
import { useLazySheet } from '../sheets/useLazySheet';

const loadUnderstand = () =>
  import('../understand/UnderstandSheet').then((module) => module.UnderstandSheet);
const loadSupport = () => import('../support/SupportSheet').then((module) => module.SupportSheet);

/** Deux aides discrètes sous une séance. « Coup de mou » n'a de sens que le jour même. */
export function SessionHelpLinks({
  activityLabel,
  isToday,
}: {
  activityLabel: string | null;
  isToday: boolean;
}) {
  const understand = useLazySheet(loadUnderstand);
  const support = useLazySheet(loadSupport);
  return (
    <div className="ak-quiet ak-help">
      {isToday ? (
        <button type="button" className="link" aria-haspopup="dialog" onClick={support.show}>
          <BatteryLowIcon size={18} />
          Coup de mou
        </button>
      ) : null}
      <button type="button" className="link" aria-haspopup="dialog" onClick={understand.show}>
        <BookOpenIcon size={18} />
        Comprendre
      </button>
      {understand.failed || support.failed ? (
        <p role="alert">Cette aide n’a pas pu s’ouvrir. Vérifiez votre connexion et réessayez.</p>
      ) : null}
      {understand.Sheet ? (
        <understand.Sheet
          open={understand.open}
          onClose={understand.hide}
          activityLabel={activityLabel}
        />
      ) : null}
      {support.Sheet ? <support.Sheet open={support.open} onClose={support.hide} /> : null}
    </div>
  );
}
