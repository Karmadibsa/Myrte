import { spawnSync } from 'node:child_process';
import { parseLocalRestoreTarget } from './local-restore-guard.mjs';

const sql = `
begin transaction read only;
select jsonb_build_object(
  'db', current_database(),
  'postgres_version', current_setting('server_version_num')::int,
  'auth_fixture_count', (select count(*)::int from auth.users where email like 'ptest%@myrte.local'),
  'profile_fixture_count', (select count(*)::int from public.profiles where social_handle like 'ptest%'),
  'session_count', (select count(*)::int from public.sessions),
  'weekly_review_count', (select count(*)::int from public.weekly_reviews),
  'fk_count', (select count(*)::int from pg_constraint where contype = 'f'
    and connamespace in ('public'::regnamespace, 'private'::regnamespace)),
  'rls_profiles', (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'rls_sessions', (select relrowsecurity from pg_class where oid = 'public.sessions'::regclass),
  'rls_weekly_reviews', (select relrowsecurity from pg_class where oid = 'public.weekly_reviews'::regclass),
  'rpc_onboarding', exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'complete_onboarding'),
  'rpc_plan', exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'create_planned_session'),
  'rpc_results', exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'record_session_result'),
  'rpc_review', exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = 'submit_weekly_review')
)::text;
commit;
`;

function fail(code) {
  // Never print PostgreSQL errors or connection details: they can include
  // credentials, SQL literals, internal addresses or fixture values.
  process.stderr.write('RESTORE_SMOKE_FAIL: ' + code + '\n');
  process.exitCode = 1;
}

let target;
try {
  target = parseLocalRestoreTarget(process.env.MYRTE_RESTORE_VERIFY_URL);
} catch {
  fail('unsafe_or_missing_isolated_target');
}

if (target) {
  const env = {
    ...process.env,
    PGHOST: target.host,
    PGPORT: target.port,
    PGDATABASE: target.database,
    PGUSER: target.user,
    PGPASSWORD: target.password,
    PGCONNECT_TIMEOUT: '5',
    PGOPTIONS: '-c statement_timeout=15000',
  };

  const result = spawnSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1'], {
    input: sql,
    encoding: 'utf8',
    env,
    timeout: 25000,
    maxBuffer: 200000,
  });
  if (result.error || result.status !== 0) {
    fail('psql_unavailable_or_restore_query_failed');
  } else {
    try {
      const line = result.stdout
        .trim()
        .split('\n')
        .find((item) => item.startsWith('{'));
      const actual = JSON.parse(line ?? 'null');
      const passed =
        actual &&
        actual.db === target.database &&
        actual.auth_fixture_count >= 2 &&
        actual.profile_fixture_count >= 2 &&
        actual.session_count >= 1 &&
        actual.weekly_review_count >= 1 &&
        actual.fk_count >= 10 &&
        actual.rls_profiles === true &&
        actual.rls_sessions === true &&
        actual.rls_weekly_reviews === true &&
        actual.rpc_onboarding === true &&
        actual.rpc_plan === true &&
        actual.rpc_results === true &&
        actual.rpc_review === true;

      if (!passed) {
        fail('synthetic_data_schema_or_rls_invariants_missing');
      } else {
        // Allowlist only. No names, emails, rows, database URL or secrets.
        process.stdout.write(
          JSON.stringify(
            {
              verdict: 'RESTORE_SMOKE_PASS',
              check: 'isolated-local-synthetic-only',
              db_isolated: true,
              auth_fixture_count: actual.auth_fixture_count,
              profile_fixture_count: actual.profile_fixture_count,
              session_count: actual.session_count,
              weekly_review_count: actual.weekly_review_count,
              foreign_key_count: actual.fk_count,
              rls_and_core_rpc_present: true,
              caveat:
                'Read-only smoke only; run pgTAP and cross-user RLS tests before certifying restoration.',
            },
            null,
            2,
          ) + '\n',
        );
      }
    } catch {
      fail('invalid_query_output');
    }
  }
}
