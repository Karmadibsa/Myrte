import { useEffect, useState } from 'react';
import { getAdminAssuranceLevel, getMyAdminRoles } from '@myrte/database';
import { LoadingState } from '@myrte/ui';
import { Page } from '../ui/Page';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { currentAdminSettings, type AdminSettingsResolution } from './admin-settings-state';

const ROLE_LABEL: Record<string, string> = {
  researcher_admin: 'Chercheur',
  technical_admin: 'Technique',
};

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
    <Page
      id="admin-settings-title"
      title="Paramètres"
      lead="Votre compte et vos droits sur l’administration."
    >
      <section aria-label="Compte administrateur">
        {current.phase === 'loading' ? (
          <LoadingState label="Vérification des paramètres…" />
        ) : current.phase === 'error' ? (
          <div>
            <p role="alert">{current.error ?? 'Vérification indisponible.'}</p>
            <button
              type="button"
              className="btn line"
              onClick={() => setRetryVersion((value) => value + 1)}
            >
              Réessayer
            </button>
          </div>
        ) : (
          <dl>
            <dt>Compte</dt>
            <dd>{user?.email ?? '—'}</dd>
            <dt>Niveau d’authentification</dt>
            <dd>
              {current.aal === 'aal2'
                ? 'Double authentification active (AAL2)'
                : (current.aal ?? '—')}
            </dd>
            <dt>Rôles</dt>
            <dd>
              {current.roles.length
                ? current.roles.map((role) => ROLE_LABEL[role] ?? role).join(', ')
                : 'Aucun'}
            </dd>
          </dl>
        )}
        <p className="fine">
          Les rôles se changent uniquement côté serveur, par une opération journalisée.
        </p>
      </section>
    </Page>
  );
}
