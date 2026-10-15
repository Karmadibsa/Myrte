import { useEffect, useState } from 'react';
import { getMyStudyActions, getMyStudyContext, withdrawFromStudy } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '../lib/user-errors';

type StudyContext = {
  participant_code: string;
  study_version: string;
  app_version_at_entry: string;
  enrolled_at: string;
  consent_verified_at: string | null;
  research_data_allowed: boolean;
  withdrawn_at: string | null;
  study_completed_at: string | null;
};
type StudyAction = {
  action_id: string;
  action_type: string;
  due_at: string | null;
  status: 'upcoming' | 'available' | 'completed' | 'skipped';
  external_url: string | null;
  completed_at: string | null;
};

function safeStudyExternalUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export function StudyPage() {
  const [context, setContext] = useState<StudyContext | null>(null);
  const [actions, setActions] = useState<StudyAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const [contextResult, actionResult] = await Promise.all([
          getMyStudyContext(supabase),
          getMyStudyActions(supabase),
        ]);
        if (!active) return;
        if (contextResult.error || actionResult.error) {
          setError(publicErrorMessage(contextResult.error ?? actionResult.error, 'study'));
          return;
        }
        setContext(((contextResult.data ?? [])[0] ?? null) as StudyContext | null);
        setActions((actionResult.data ?? []) as StudyAction[]);
      } catch (cause) {
        if (active) setError(publicErrorMessage(cause, 'study'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [reloadKey]);

  if (loading) return <p role="status">Chargement de l’espace Étude…</p>;
  if (error && !context) return <section aria-labelledby="study-title">
    <h1 id="study-title">Étude</h1>
    <p role="alert">{error}</p>
    <button type="button" onClick={() => setReloadKey((value) => value + 1)}>Réessayer le chargement de l’étude</button>
  </section>;
  if (!context) return <section><h1>Étude</h1><p>Ce compte ne participe pas actuellement à l’expérimentation.</p></section>;

  async function onWithdraw() {
    if (busy || context?.withdrawn_at) return;
    if (!window.confirm(
      'Vous allez vous retirer de l’étude. Votre compte Myrte ne sera pas supprimé. Les actions de recherche futures ne seront plus proposées. Continuer ?',
    )) return;

    setBusy(true);
    setError(null);
    setStatus(null);

    try {
      const result = await withdrawFromStudy(supabase);
      if (result.error) {
        setError(publicErrorMessage(result.error, 'study'));
        return;
      }

      const confirmed = Array.isArray(result.data) ? result.data[0] : null;
      if (!confirmed || typeof confirmed.withdrawn_at !== 'string') {
        setError('Le serveur n’a pas confirmé le retrait. Rechargez l’espace Étude pour vérifier son état.');
        return;
      }

      // The withdrawal RPC is authoritative. Keep its confirmed outcome on
      // screen even if the subsequent refresh fails or the network drops.
      setContext((previous) => previous ? { ...previous, withdrawn_at: confirmed.withdrawn_at } : previous);
      setActions((previous) => previous.map((action) =>
        action.status === 'upcoming' || action.status === 'available'
          ? { ...action, status: 'skipped' } : action));
      setStatus('Votre retrait de l’étude est enregistré. Votre compte Myrte reste actif.');

      const [contextResult, actionResult] = await Promise.all([
        getMyStudyContext(supabase),
        getMyStudyActions(supabase),
      ]);

      if (contextResult.error) {
        setError(publicErrorMessage(contextResult.error, 'study'));
        return;
      }
      if (actionResult.error) {
        setError(publicErrorMessage(actionResult.error, 'study'));
        return;
      }

      setContext(((contextResult.data ?? [])[0] ?? null) as StudyContext | null);
      setActions((actionResult.data ?? []) as StudyAction[]);
    } catch (cause) {
      setError(publicErrorMessage(cause, 'study'));
    } finally {
      setBusy(false);
    }
  }

  const available = actions.filter((action) => action.status === 'available');
  return <section aria-labelledby="study-title">
    <h1 id="study-title">Étude</h1>
    <p>Cet espace est temporaire et séparé des fonctions permanentes de Myrte.</p>
    {error ? <div>
      <p role="alert">{error}</p>
      <button type="button" onClick={() => setReloadKey((value) => value + 1)}>Réessayer le chargement de l’étude</button>
    </div> : null}
    <dl>
      <dt>Code participant</dt><dd>{context.participant_code}</dd>
      <dt>Version de l’étude</dt><dd>{context.study_version}</dd>
      <dt>Version de Myrte à l’entrée</dt><dd>{context.app_version_at_entry}</dd>
      <dt>Participation</dt><dd>{context.withdrawn_at ? 'Retirée' : context.study_completed_at ? 'Terminée' : 'En cours'}</dd>
    </dl>
    <h2>À faire</h2>
    {available.length === 0 ? <p>Aucune action de recherche n’est demandée pour le moment.</p> : <ul>{available.map((action) => {
      const externalUrl=safeStudyExternalUrl(action.external_url);
      return <li key={action.action_id}>
        <strong>{action.action_type}</strong>{action.due_at ? ` — échéance ${new Date(action.due_at).toLocaleString('fr-FR')}` : ''}
        {externalUrl ? <> — <a href={externalUrl} target="_blank" rel="noopener noreferrer">Ouvrir le formulaire ou l’information</a></> : null}
      </li>;
    })}</ul>}
    <h2>Étapes</h2>
    <ul>{actions.map((action) => <li key={action.action_id}>{action.action_type} — {action.status}{action.completed_at ? ` — terminé le ${new Date(action.completed_at).toLocaleDateString('fr-FR')}` : ''}</li>)}</ul>
    <p><small>Une action externe n’est pas marquée terminée simplement parce que vous avez ouvert son lien.</small></p>
    <h2>Participation à l’étude</h2>
    {status ? <p role="status">{status}</p> : null}
    {context.withdrawn_at ? (
      <p>Votre participation à l’étude est retirée. Votre compte Myrte reste utilisable normalement.</p>
    ) : (
      <>
        <p>Vous pouvez quitter l’étude sans supprimer votre compte Myrte. Les étapes de recherche futures ne seront alors plus proposées.</p>
        <button type="button" disabled={busy} onClick={() => void onWithdraw()}>
          {busy ? 'Enregistrement…' : 'Me retirer de l’étude'}
        </button>
      </>
    )}
  </section>;
}
