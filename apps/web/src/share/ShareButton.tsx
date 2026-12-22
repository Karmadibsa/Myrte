import { ShareIcon } from '@myrte/ui';
import type { HistoryRow } from '../history/read-contract';
import { useLazySheet } from '../sheets/useLazySheet';

const loadShare = () => import('./ShareSheet').then((module) => module.ShareSheet);

export function ShareButton({ rows, today }: { rows: readonly HistoryRow[]; today: string }) {
  const share = useLazySheet(loadShare);
  return (
    <>
      <button type="button" className="link" aria-haspopup="dialog" onClick={share.show}>
        <ShareIcon size={18} />
        Partager
      </button>
      {share.failed ? (
        <p role="alert">Le partage n’a pas pu s’ouvrir. Vérifiez votre connexion et réessayez.</p>
      ) : null}
      {share.Sheet ? (
        <share.Sheet open={share.open} onClose={share.hide} rows={rows} today={today} />
      ) : null}
    </>
  );
}
