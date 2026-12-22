/**
 * Faux client Supabase de la démo : mêmes appels, mêmes écrans, mêmes contrôles de lecture que
 * la vraie application. Seule la source change. Rien ne sort du navigateur.
 */
import type { AuthChangeEvent, Session, SupabaseClient } from '@supabase/supabase-js';
import { reactionCatalog, reasonCatalog } from './catalog';
import { accountHandlers } from './handlers-account';
import { bilanHandlers } from './handlers-bilan';
import { labelHandlers } from './handlers-labels';
import { routineHandlers } from './handlers-routine';
import { sessionHandlers } from './handlers-sessions';
import { socialHandlers } from './handlers-social';
import { RpcError, type Args, type Handler } from './rpc';
import type { World } from './world';

type Row = Record<string, unknown>;
type Failure = { message: string; code: string; details: string; hint: string };
type Result = { data: unknown; error: Failure | null; status: number; statusText: string };

export const handlers: Record<string, Handler> = {
  ...sessionHandlers,
  ...routineHandlers,
  ...bilanHandlers,
  ...labelHandlers,
  ...socialHandlers,
  ...accountHandlers,
};

const tables: Record<string, (world: World) => Row[]> = {
  activity_types: (world) => world.activities,
  challenge_participants: (world) =>
    world.challenges.flatMap((row) =>
      row.participants
        .filter((item) => item.user_id === world.user_id)
        .map((item) => ({ ...item, challenge_id: row.id })),
    ),
  challenges: (world) => world.challenges,
  practice_profile_changes: (world) => world.practice_changes,
  practice_profiles: (world) => (world.practice ? [world.practice] : []),
  profiles: (world) => (world.profile ? [world.profile] : []),
  reason_catalog: () => reasonCatalog,
  session_feelings: (world) =>
    Object.entries(world.feelings).map(([session_id, feeling_score]) => ({
      session_id,
      feeling_score,
    })),
  session_result_reasons: (world) =>
    world.reasons.map((row) => ({
      ...row,
      reason_catalog: reasonCatalog.find((reason) => reason.id === row.reason_id),
    })),
  sessions: (world) => world.sessions,
  social_preferences: (world) => [{ user_id: world.user_id, comment_mode: world.comment_mode }],
  social_reaction_catalog: () => reactionCatalog,
  trend_evidence: () => [],
  trends: (world) => world.trends,
  user_activity_preferences: (world) =>
    world.preferences.map((row) => ({
      ...row,
      activity_types: world.activities.find((item) => item.id === row.activity_type_id),
    })),
  weekly_reviews: (world) => world.reviews,
};
export const demoTables = Object.keys(tables);

const succeed = (data: unknown): Result => ({
  // Une copie, comme le ferait le réseau : l'écran ne doit jamais modifier la base en douce.
  data: data === undefined ? null : structuredClone(data),
  error: null,
  status: 200,
  statusText: 'OK',
});
const fail = (message: string, code: string): Result => ({
  data: null,
  error: { message, code, details: '', hint: '' },
  status: 400,
  statusText: 'Bad Request',
});

/** Petit constructeur de requêtes : ce que l'application utilise de PostgREST, rien de plus. */
class DemoQuery implements PromiseLike<Result> {
  private keep: Array<(row: Row) => boolean> = [];
  private sort: Array<{ column: string; ascending: boolean }> = [];
  private max = Infinity;
  private one: 'many' | 'maybe' | 'single' = 'many';

  constructor(private readonly read: () => Row[]) {}

  private where(test: (row: Row) => boolean) {
    this.keep.push(test);
    return this;
  }
  select() {
    return this;
  }
  eq(column: string, value: unknown) {
    return this.where((row) => row[column] === value);
  }
  neq(column: string, value: unknown) {
    return this.where((row) => row[column] !== value);
  }
  is(column: string, value: unknown) {
    return this.where((row) => (row[column] ?? null) === value);
  }
  in(column: string, values: unknown[]) {
    return this.where((row) => values.includes(row[column]));
  }
  gte(column: string, value: string | number) {
    return this.where((row) => (row[column] as string | number) >= value);
  }
  lte(column: string, value: string | number) {
    return this.where((row) => (row[column] as string | number) <= value);
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.sort.push({ column, ascending: options?.ascending !== false });
    return this;
  }
  limit(count: number) {
    this.max = count;
    return this;
  }
  maybeSingle() {
    this.one = 'maybe';
    return this;
  }
  single() {
    this.one = 'single';
    return this;
  }

  private run(): Result {
    const rows = this.read()
      .filter((row) => this.keep.every((test) => test(row)))
      .sort((a, b) => {
        for (const { column, ascending } of this.sort) {
          const [x, y] = [a[column], b[column]] as [string | number, string | number];
          const order =
            typeof x === 'string' ? x.localeCompare(String(y), 'fr') : Number(x) - Number(y);
          if (order !== 0) return ascending ? order : -order;
        }
        return 0;
      })
      .slice(0, this.max);
    if (this.one === 'many') return succeed(rows);
    if (rows.length > 1 || (this.one === 'single' && rows.length === 0))
      return fail('JSON object requested, multiple (or no) rows returned', 'PGRST116');
    return succeed(rows[0] ?? null);
  }
  then<A = Result, B = never>(
    onDone?: ((value: Result) => A | PromiseLike<A>) | null,
    onError?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): Promise<A | B> {
    return Promise.resolve()
      .then(() => this.run())
      .then(onDone, onError);
  }
}

export type DemoClientOptions = {
  world: () => World;
  save: () => void;
  /** Prévient la maquette de ce que la personne vient de faire. */
  notify?: (name: string, args: Args) => void;
};

export function createDemoClient({ world, save, notify }: DemoClientOptions): SupabaseClient {
  const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();
  let session: Session | null = null;

  /** Un seul objet par connexion : l'application compare les références, pas les contenus. */
  function current(): Session | null {
    const { signed_in, user_id, email } = world();
    if (!signed_in) return (session = null);
    if (session?.user.id !== user_id)
      session = {
        access_token: `demo-${user_id}-${Date.now()}`,
        refresh_token: 'demo',
        expires_in: 86_400,
        expires_at: Math.floor(Date.now() / 1000) + 86_400,
        token_type: 'bearer',
        user: {
          id: user_id,
          aud: 'authenticated',
          email,
          app_metadata: {},
          user_metadata: {},
          created_at: '2026-01-01T00:00:00.000Z',
        },
      };
    return session;
  }
  const emit = (event: AuthChangeEvent) => {
    const next = current();
    for (const listener of [...listeners]) listener(event, next);
  };
  const done = <T>(data: T) => Promise.resolve({ data, error: null });

  const auth = {
    getSession: () => done({ session: current() }),
    getUser: () => done({ user: current()?.user ?? null }),
    onAuthStateChange: (listener: (event: AuthChangeEvent, session: Session | null) => void) => {
      listeners.add(listener);
      queueMicrotask(() => {
        if (listeners.has(listener)) listener('INITIAL_SESSION', current());
      });
      return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
    },
    signInWithPassword: ({ email }: { email: string }) => {
      const state = world();
      Object.assign(state, { signed_in: true, registered: true, email });
      save();
      notify?.('auth.signIn', {});
      emit('SIGNED_IN');
      return done({ session: current(), user: current()?.user ?? null });
    },
    signUp: ({ email }: { email: string }) => {
      Object.assign(world(), { registered: true, email });
      save();
      notify?.('auth.signUp', {});
      return done({ session: null, user: null });
    },
    signOut: ({ scope }: { scope?: string } = {}) => {
      if (scope !== 'others') {
        world().signed_in = false;
        save();
        notify?.('auth.signOut', {});
        emit('SIGNED_OUT');
      }
      return Promise.resolve({ error: null });
    },
    resetPasswordForEmail: () => done({}),
    resend: () => done({ user: null, session: null }),
    updateUser: () => done({ user: current()?.user ?? null }),
    mfa: {
      getAuthenticatorAssuranceLevel: () => done({ currentLevel: 'aal1', nextLevel: 'aal1' }),
      listFactors: () => done({ all: [], totp: [], phone: [] }),
    },
  };

  const toDataUrl = (file: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error ?? new Error('photo_unreadable'));
      reader.readAsDataURL(file);
    });
  const storage = {
    from: () => ({
      upload: async (path: string, file: Blob) => {
        world().photos[path] = await toDataUrl(file);
        save();
        return { data: { path }, error: null };
      },
      remove: (paths: string[]) => {
        for (const path of paths) delete world().photos[path];
        save();
        return done([]);
      },
      createSignedUrl: (path: string) => {
        const signedUrl = world().photos[path];
        return Promise.resolve(
          signedUrl
            ? { data: { signedUrl }, error: null }
            : { data: null, error: new Error('Object not found') },
        );
      },
      list: () => done([]),
    }),
  };

  const client = {
    auth,
    storage,
    functions: { invoke: () => done({ ok: true }) },
    from: (table: string) => {
      const read = tables[table];
      if (!read) throw new Error(`Table absente de la démo : ${table}`);
      return new DemoQuery(() => read(world()));
    },
    rpc: async (name: string, args: Args = {}): Promise<Result> => {
      await Promise.resolve();
      const handler = handlers[name];
      if (!handler) {
        console.error(`Fonction absente de la démo : ${name}`);
        return fail('demo_unavailable', 'demo');
      }
      if (!world().signed_in) return fail('not_authenticated', '28000');
      try {
        const result = succeed(handler(world(), args));
        save();
        notify?.(name, args);
        return result;
      } catch (cause) {
        if (cause instanceof RpcError) return fail(cause.message, cause.code);
        throw cause;
      }
    },
  };
  return client as unknown as SupabaseClient;
}
