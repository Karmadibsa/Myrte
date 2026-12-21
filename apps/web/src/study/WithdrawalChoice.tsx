import { useCallback, useEffect, useState } from 'react';
import { chooseStudyWithdrawalData, getMyWithdrawalStatus } from '@myrte/database';
import { supabase } from '../lib/supabase';

type Status = {
  withdrawn: boolean;
  choice: 'delete' | 'keep_pseudonymised' | null;
  auto_delete_on?: string;
};

function parseStatus(value: unknown): Status | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.withdrawn !== 'boolean') return null;
  const choice = v.choice === 'delete' || v.choice === 'keep_pseudonymised' ? v.choice : null;
  return {
    withdrawn: v.withdrawn,
    choice,
    ...(typeof v.auto_delete_on === 'string' ? { auto_delete_on: v.auto_delete_on } : {}),
  };
}

/**
 * Après un retrait, la personne décide du sort de ses réponses. Aucune option
 * n'est pré-cochée ; sans réponse sous 30 jours, les réponses sont supprimées.
 */
export function WithdrawalChoice() {
  const [status, setStatus] = useState<Status | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await getMyWithdrawalStatus(supabase);
    if (!result.error) setStatus(parseStatus(result.data));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function choose(choice: 'delete' | 'keep_pseudonymised') {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await chooseStudyWithdrawalData(supabase, choice);
      if (result.error) {
        setError('Votre choix n’a pas pu être enregistré. Réessayez dans un instant.');
        return;
      }
      await load();
    } catch {
      setError('Votre choix n’a pas pu être enregistré. Réessayez dans un instant.');
    } finally {
      setPending(false);
    }
  }

  if (!status?.withdrawn) return null;

  return (
    <section className="ak-block" aria-labelledby="withdrawal-choice-title">
      <h2 id="withdrawal-choice-title" className="h3">
        Vos réponses déjà données
      </h2>
      {status.choice === 'delete' ? (
        <p role="status">Vos réponses à l’étude sont supprimées.</p>
      ) : (
        <>
          {status.choice === 'keep_pseudonymised' ? (
            <p role="status">
              Choix enregistré : vos réponses sont conservées sous un code, sans vos textes libres,
              pour l’étude uniquement. Vous pouvez encore choisir de les supprimer.
            </p>
          ) : (
            <p>
              Vous pouvez décider maintenant de ce que deviennent les réponses données avant votre
              retrait. Sans réponse
              {status.auto_delete_on ? ` avant le ${status.auto_delete_on}` : ' sous 30 jours'},
              elles seront supprimées.
            </p>
          )}
          <p>
            Conservées, elles restent liées à un code et non à votre nom, mais ne sont pas
            totalement anonymes : l’étude compte peu de participants.
          </p>
          {error ? <p role="alert">{error}</p> : null}
          <button
            type="button"
            className="btn soft"
            disabled={pending}
            onClick={() => void choose('delete')}
          >
            Supprimer mes réponses
          </button>
          {status.choice === 'keep_pseudonymised' ? null : (
            <button
              type="button"
              className="btn soft"
              disabled={pending}
              onClick={() => void choose('keep_pseudonymised')}
            >
              Les garder pour l’étude, sous un code
            </button>
          )}
        </>
      )}
    </section>
  );
}
