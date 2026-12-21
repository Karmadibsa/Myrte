/* La démo affiche la vraie application (apps/web, construite avec des données fictives) dans un
   cadre servi sur la même adresse. Ce module réunit tout ce que la maquette sait de ce cadre. */
import type { ActivePersonaId } from '../data/cercle-axel-seed';
import type { FeedbackKind } from '../feedback/feedback-types';
import type { AppEvent } from './model';

export const DEMO_APP_PATH = '/demo-app';
/** Préfixe de tout ce que la démo range dans le navigateur (apps/web/src/demo/isolate.ts). */
const STORAGE_PREFIX = 'myrte-demo:';
const FRAME_LOADED = 'myrte:demo-loaded';

export type DemoQuestionnaire = 'J0' | 'J14' | 'J28' | 'J42' | 'pause';
export const DEMO_QUESTIONNAIRES: readonly { id: DemoQuestionnaire; label: string }[] = [
  { id: 'J0', label: 'Départ (J0)' },
  { id: 'J14', label: 'Point J14' },
  { id: 'J28', label: 'Bilan J28' },
  { id: 'J42', label: 'Suivi J42' },
  { id: 'pause', label: 'Après une pause' },
];

type DemoWindow = Window & {
  myrteDemo?: {
    questionnaire: (key: DemoQuestionnaire) => void;
    theme: (theme: 'light' | 'dark') => void;
  };
};

export const frameName = (persona: ActivePersonaId): string => `${STORAGE_PREFIX}${persona}`;

export function demoWindow(): DemoWindow | null {
  const frame = document.querySelector<HTMLIFrameElement>(`iframe[name^="${STORAGE_PREFIX}"]`);
  return (frame?.contentWindow as DemoWindow | null | undefined) ?? null;
}

/* ---------- Messages reçus du cadre ---------- */

export type DemoMessage = { source: 'myrte-demo'; name: string; args: Record<string, unknown> };

export function isDemoMessage(data: unknown): data is DemoMessage {
  const message = data as Partial<DemoMessage> | null;
  return message?.source === 'myrte-demo' && typeof message.name === 'string';
}

const EVENTS: Readonly<Record<string, AppEvent>> = {
  complete_onboarding: 'onboarding.done',
  activate_session_plan_b: 'session.planb',
  create_support_request_idempotent: 'sos.sent',
  respond_support_request: 'sos.reply',
  send_encouragement_idempotent: 'circle.encouraged',
  submit_my_questionnaire: 'questionnaire.sent',
  'auth.signIn': 'auth.signin',
  'auth.signOut': 'auth.signout',
};
const RESULT_EVENTS: Readonly<Record<string, AppEvent>> = {
  completed_as_planned: 'session.done',
  completed_adapted: 'session.adapted',
  cancelled: 'session.cancelled',
};

/** Traduit une action faite dans l'application en événement suivi par les missions. */
export function eventOf({ name, args }: DemoMessage): { event: AppEvent; detail?: string } | null {
  if (name === 'record_session_result_idempotent') {
    const event = RESULT_EVENTS[String(args.p_result_status)];
    return event ? { event } : null;
  }
  if (name === 'sankey') {
    const planB = /^plan b/i.test(String(args.label ?? '').trim());
    return planB
      ? { event: 'sankey.filter', detail: 'plan_b_rescheduled' }
      : { event: 'sankey.filter' };
  }
  const event = EVENTS[name];
  return event ? { event } : null;
}

export interface DemoFeedback {
  kind: FeedbackKind;
  title: string;
  message: string;
  severity: string;
  screen: string;
  category: string;
  element: string;
}

/** Le vrai formulaire « Bug ou idée ? » de l'application, relu pour l'envoi aux retours de test. */
export function feedbackOf({ args }: DemoMessage): DemoFeedback {
  const meta = (args.p_metadata ?? {}) as Record<string, unknown>;
  const title = String(meta.title ?? '');
  const summary = String(args.p_summary ?? '');
  const opening = `${title} — `;
  return {
    kind: args.p_kind === 'bug' ? 'bug' : 'idea',
    title,
    message: summary.startsWith(opening) ? summary.slice(opening.length) : summary,
    severity: String(args.p_severity ?? ''),
    screen: screenNameOf(String(args.p_route_path ?? '/')),
    category: String(args.p_category ?? ''),
    element: String(meta.element_path ?? '') || 'Pas d’élément précis',
  };
}

/* ---------- Écrans ---------- */

const SCREENS: readonly (readonly [prefix: string, name: string])[] = [
  ['/accueil', 'Aujourd’hui'],
  ['/semaine', 'Ma semaine'],
  ['/seances/spontanee', 'Activité spontanée'],
  ['/seances', 'Fiche de séance'],
  ['/suivi/historique', 'Historique'],
  ['/suivi/bilans', 'Bilans de semaine'],
  ['/suivi/tendances', 'Tendances'],
  ['/suivi', 'Bilan'],
  ['/cercle/fil', 'Fil, défis et sorties'],
  ['/cercle', 'Cercle'],
  ['/objectifs', 'Objectifs'],
  ['/profil', 'Profil'],
  ['/reglages', 'Réglages'],
  ['/parametres', 'Réglages'],
  ['/etude/questionnaire', 'Questionnaire'],
  ['/etude', 'Étude'],
  ['/bienvenue/etude', 'Présentation de l’étude'],
  ['/bienvenue', 'Bienvenue'],
  ['/onboarding', 'Préparation du compte'],
  ['/inscription', 'Inscription'],
  ['/connexion', 'Connexion'],
  ['/mot-de-passe-oublie', 'Mot de passe oublié'],
  ['/aide', 'Aide'],
];

export function screenNameOf(path: string): string {
  const found = SCREENS.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
  return found?.[1] ?? 'Application';
}

/* ---------- Cadre : ouverture, chargement, remise à zéro ---------- */

/** Un compte pas encore créé commence par la page de bienvenue, comme un vrai nouvel inscrit. */
export function startPath(persona: ActivePersonaId): string {
  if (persona !== 'new_user') return '/accueil';
  try {
    const world = JSON.parse(
      localStorage.getItem(`${STORAGE_PREFIX}world.v1.new_user`) ?? '{}',
    ) as {
      signed_in?: boolean;
    };
    return world.signed_in ? '/accueil' : '/bienvenue';
  } catch {
    return '/bienvenue';
  }
}

/** Le premier affichage doit déjà avoir le bon thème, sans éclair clair ou sombre. */
export function presetTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}myrte.web.theme`, theme);
  } catch {
    /* stockage indisponible : le thème est appliqué une fois le cadre chargé */
  }
}

export const announceFrameLoaded = (): boolean => window.dispatchEvent(new Event(FRAME_LOADED));

export function onFrameLoaded(run: () => void): () => void {
  window.addEventListener(FRAME_LOADED, run);
  return () => window.removeEventListener(FRAME_LOADED, run);
}

/** Efface uniquement ce que la démo a rangé : jamais les données de la vraie application. */
export async function clearDemoData(): Promise<void> {
  for (const area of ['localStorage', 'sessionStorage'] as const) {
    try {
      const storage = window[area];
      for (const key of Object.keys(storage))
        if (key.startsWith(STORAGE_PREFIX)) storage.removeItem(key);
    } catch {
      /* stockage indisponible : rien à effacer */
    }
  }
  try {
    const databases = (await indexedDB.databases?.()) ?? [];
    await Promise.all(
      databases
        .filter(({ name }) => name?.startsWith(STORAGE_PREFIX))
        .map(
          ({ name }) =>
            new Promise<void>((resolve) => {
              const request = indexedDB.deleteDatabase(name!);
              request.onsuccess = request.onerror = request.onblocked = () => resolve();
            }),
        ),
    );
  } catch {
    /* base locale indisponible (navigation privée) */
  }
}
