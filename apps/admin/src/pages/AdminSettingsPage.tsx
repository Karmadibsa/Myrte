import { useEffect, useState } from 'react';
import { getAdminAssuranceLevel, getMyAdminRoles } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { currentAdminSettings, type AdminSettingsResolution } from './admin-settings-state';

export function AdminSettingsPage() {
  const { user, session } = useAuth();
  const [retryVersion, setRetryVersion] = useState(0);
  const [resolution, setResolution] = useState<AdminSettingsResolution>({
    userId: null,
    authSession: null,
    phase: 'loading',
    aal: null,
    roles: [],
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!user || !session)
      return () => {
        cancelled = true;
      };

    const userId = user.id;
    const authSession = session;
    setResolution({
      userId,
      authSession,
      phase: 'loading',
      aal: null,
      roles: [],
      error: null,
    });

    void (async () => {
      try {
        const [assurance, admin] = await Promise.all([
          getAdminAssuranceLevel(supabase),
          getMyAdminRoles(supabase),
        ]);
        if (cancelled) return;
        if (assurance.error || !assurance.data || admin.error) {
          setResolution({
            userId,
            authSession,
            phase: 'error',
            aal: null,
            roles: [],
            error: 'Impossible de vérifier les paramètres administrateur.',
          });
          return;
        }
        setResolution({
          userId,
          authSession,
          phase: 'ready',
          aal: assurance.data.currentLevel,
          roles: admin.roles,
          error: null,
        });
      } catch {
        if (!cancelled) {
          setResolution({
            userId,
            authSession,
            phase: 'error',
            aal: null,
            roles: [],
            error: 'Impossible de vérifier les paramètres administrateur.',
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id, session, retryVersion]);

  const current = currentAdminSettings(user?.id ?? null, session, resolution);
  return (
    <section aria-labelledby="admin-settings-title">
      <h1 id="admin-settings-title">Paramètres administrateur</h1>
      {current.phase === 'loading' ? (
        <p role="status">Vérification des paramètres…</p>
      ) : current.phase === 'error' ? (
        <div>
          <p role="alert">{current.error ?? 'Vérification indisponible.'}</p>
          <button type="button" onClick={() => setRetryVersion((value) => value + 1)}>
            Réessayer
          </button>
        </div>
      ) : (
        <dl>
          <dt>Compte</dt>
          <dd>{user?.email ?? '—'}</dd>
          <dt>Niveau d’authentification</dt>
          <dd>{current.aal ?? '—'}</dd>
          <dt>Rôles serveur</dt>
          <dd>{current.roles.length ? current.roles.join(', ') : 'Aucun'}</dd>
        </dl>
      )}
      <p>
        Les rôles ne sont pas modifiables depuis le navigateur. Toute élévation de privilège reste
        une opération serveur explicite et auditée.
      </p>
    </section>
  );
}
