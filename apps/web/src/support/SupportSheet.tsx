import { createSupportRequest, getCircleRelationships } from '@myrte/database';
import { LoadingState, Sheet } from '@myrte/ui';
import { useState } from 'react';
import { Link } from 'react-router';
import { supabase } from '../lib/supabase';
import { usePrivateRead } from '../lib/usePrivateRead';
import { publicErrorMessage } from '../lib/user-errors';
import { listNames, requireSupportRecipients, type SupportRecipient } from './recipients';
import '../sheets/sheets.css';

async function loadRecipients(): Promise<SupportRecipient[]> {
  const result = await getCircleRelationships(supabase);
  if (result.error) throw result.error;
  return requireSupportRecipients(result.data);
}
const recipientsError = (cause: unknown) => publicErrorMessage(cause, 'social');

/** « Coup de mou » : prévenir ses Amis proches en deux gestes (CDC V2 §4.3 et §9.4). */
export function SupportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, phase, error, retry } = usePrivateRead(loadRecipients, recipientsError);
  // Chacun est prévenu par défaut ; les prénoms sont affichés et se retirent d'un appui.
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const chosen = (data ?? []).filter((person) => !removed.includes(person.id));

  function toggle(id: string) {
    setRemoved((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    setRequestId(crypto.randomUUID());
  }

  async function send() {
    if (busy || chosen.length === 0) return;
    setBusy(true);
    setSendError(null);
    try {
      const result = await createSupportRequest(supabase, {
        recipientUserIds: chosen.map((person) => person.id),
        clientRequestId: requestId,
      });
      if (result.error) throw result.error;
      setSentTo(listNames(chosen.map((person) => person.name)));
      setRequestId(crypto.randomUUID());
    } catch (cause) {
      setSendError(publicErrorMessage(cause, 'social'));
    } finally {
      setBusy(false);
    }
  }

  function close() {
    onClose();
    setSentTo(null);
    setSendError(null);
  }

  const ready = !sentTo && data && data.length > 0;
  return (
    <Sheet
      open={open}
      onClose={close}
      kicker="Coup de mou"
      title={sentTo ? 'C’est envoyé' : 'Demander un encouragement'}
      footer={
        ready ? (
          <button
            type="button"
            className="btn now big"
            disabled={busy || chosen.length === 0}
            onClick={() => void send()}
          >
            {busy ? 'Envoi…' : 'Envoyer la demande'}
          </button>
        ) : sentTo ? (
          <button type="button" className="btn soft big" onClick={close}>
            Fermer
          </button>
        ) : undefined
      }
    >
      {phase === 'loading' ? <LoadingState label="Chargement de vos Amis proches…" /> : null}
      {error ? (
        <div>
          <p role="alert">{error}</p>
          <button type="button" className="btn soft" onClick={retry}>
            Réessayer le chargement
          </button>
        </div>
      ) : null}
      {data && data.length === 0 ? (
        <>
          <p>
            Il faut au moins un Ami proche qui accepte ces demandes. Vous pouvez en ajouter un dans
            votre Cercle.
          </p>
          <Link className="btn soft big" to="/cercle">
            Ouvrir mon Cercle
          </Link>
        </>
      ) : null}
      {ready ? (
        <>
          <p>
            Un simple signal, sans détail sur votre séance. Vos Amis proches pourront vous répondre
            par un encouragement.
          </p>
          <div className="sheet-chips" role="group" aria-label="Qui prévenir">
            {data.map((person) => (
              <button
                key={person.id}
                type="button"
                className="chip"
                aria-pressed={!removed.includes(person.id)}
                disabled={busy}
                onClick={() => toggle(person.id)}
              >
                {person.name}
              </button>
            ))}
          </div>
          {chosen.length === 0 ? <p className="muted">Choisissez au moins une personne.</p> : null}
        </>
      ) : null}
      {sentTo ? (
        <p role="status">
          Demande envoyée à {sentTo}. En attendant, vous pouvez faire plus court, ou vous arrêter là
          pour aujourd’hui.
        </p>
      ) : null}
      {sendError ? <p role="alert">{sendError}</p> : null}
    </Sheet>
  );
}
