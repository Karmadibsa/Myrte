import { useState } from 'react';
import { setAdminStatisticsExclusion, type AdminStatisticsExclusion } from '@myrte/database';
import { publicErrorMessage } from '@myrte/domain';
import { supabase } from '../lib/supabase';

const KIND_FR = { creator: 'compte du concepteur', test: 'compte de test' } as const;

/** Livrable 2 : les comptes du concepteur et de test ne comptent pas dans l'étude. */
export function StatisticsExclusion({
  participantCode,
  exclusion,
  onChanged,
}: {
  participantCode: string;
  exclusion: AdminStatisticsExclusion;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = async (kind: AdminStatisticsExclusion['kind']) => {
    setBusy(true);
    setError(null);
    try {
      const result = await setAdminStatisticsExclusion(supabase, participantCode, kind);
      if (result.error) throw result.error;
      onChanged();
    } catch (cause) {
      setError(publicErrorMessage(cause, 'administration'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {exclusion.kind ? (
        <>
          <p>Hors statistiques et hors export : {KIND_FR[exclusion.kind]}.</p>
          {exclusion.automatic ? (
            <p className="fine">Automatique, car ce compte a accès à l’espace chercheur.</p>
          ) : (
            <button
              type="button"
              className="btn line"
              disabled={busy}
              onClick={() => void change(null)}
            >
              Remettre dans les statistiques
            </button>
          )}
        </>
      ) : (
        <details>
          <summary>Ce n’est pas un vrai participant ?</summary>
          <p className="fine">
            Le compte sort des statistiques et de l’export. Vous pourrez l’y remettre.
          </p>
          <div className="inline-row">
            <button
              type="button"
              className="btn line"
              disabled={busy}
              onClick={() => void change('creator')}
            >
              C’est mon compte
            </button>
            <button
              type="button"
              className="btn line"
              disabled={busy}
              onClick={() => void change('test')}
            >
              Compte de test
            </button>
          </div>
        </details>
      )}
      {error ? <p role="alert">{error}</p> : null}
    </>
  );
}
