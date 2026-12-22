import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { basename, join, relative } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const portablePath = (file) => file.replaceAll('\\', '/');
const failures = [];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (
      ['node_modules', '.git', 'dist', 'dist-site', 'playwright-report', 'test-results'].includes(
        entry.name,
      )
    )
      continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else out.push(path);
  }
  return out;
}

const files = await walk(root);
// Prevent accidental reintroduction of raw Supabase/transport errors in the UI.
// This is a lexical fail-fast guard; unit/E2E reviews remain mandatory.
for (const file of files) {
  const name = portablePath(relative(root, file));
  const isUiFile =
    (name.startsWith('apps/web/src/') || name.startsWith('apps/admin/src/')) &&
    (name.includes('/pages/') || name.includes('/auth/')) &&
    name.endsWith('.tsx');
  if (!isUiFile) continue;
  const source = await readFile(file, 'utf8');
  if (/setError\(\s*(?:[A-Za-z_$][\w$]*\.)?error\.message\s*\)/.test(source)) {
    failures.push(name + ': raw backend error passed to setError; use publicErrorMessage');
  }
  if (/setError\(\s*cause\s+instanceof\s+Error\s*\?\s*cause\.message/.test(source)) {
    failures.push(name + ': raw thrown error passed to setError; use publicErrorMessage');
  }
}

// Ton des textes : aucune formule qui laisse entendre que l’effort est « à moitié ».
const TON_INTERDIT = [
  /à (son|mon|ton|ta|votre) (propre )?rythme/i,
  /à (ta|sa|ma) façon/i,
  /sans culpabilis/i,
  /sans culpabilité/i,
  /aurai(en)?t compté comme ratées/i,
];
for (const file of files) {
  const name = portablePath(relative(root, file));
  const isText =
    (name.startsWith('apps/prototype/src/') || name.startsWith('apps/web/src/')) &&
    /\.(tsx?|html)$/.test(name) &&
    !/\.test\./.test(name);
  if (!isText) continue;
  const source = await readFile(file, 'utf8');
  for (const motif of TON_INTERDIT) {
    const m = source.match(motif);
    if (m) failures.push(name + ': formule à éviter « ' + m[0] + ' »');
  }
}

// Les photos du Cercle sont servies par Supabase Storage (URL signées) : sans cette source, la
// politique de sécurité du site les bloque en ligne alors que tout marche en local.
for (const name of ['netlify.toml']) {
  const source = await readFile(join(root, name), 'utf8');
  if (!/img-src [^;]*https:\/\/\*\.supabase\.co/.test(source)) {
    failures.push(name + ': img-src must allow https://*.supabase.co (Circle photos)');
  }
}

const sqlFiles = files
  .filter((f) => portablePath(f).includes('/supabase/migrations/') && f.endsWith('.sql'))
  .sort();

const pgTapFiles = files
  .filter((f) => portablePath(f).includes('/supabase/tests/') && f.endsWith('.sql'))
  .sort();
if (sqlFiles.length === 0) {
  failures.push('supabase/migrations: no SQL migrations discovered; check path handling');
}
if (pgTapFiles.length === 0) {
  failures.push('supabase/tests: no pgTAP SQL tests discovered; check path handling');
}

const pgTapAssertionNames = [
  'ok',
  'is',
  'isnt',
  'like',
  'unlike',
  'matches',
  'imatches',
  'throws_ok',
  'lives_ok',
  'is_empty',
  'results_eq',
  'isnt_empty',
  'has_function',
  'has_table',
  'has_column',
  'has_index',
  'function_privs_are',
  'table_privs_are',
  'policies_are',
];

const pgTapNumbers = pgTapFiles
  .map((file) => {
    const match = basename(file).match(/^(\d{4})_/);
    if (!match) {
      failures.push(
        `${relative(root, file)}: pgTAP filename must start with a four-digit sequence`,
      );
      return null;
    }
    return Number(match[1]);
  })
  .filter((value) => value !== null);

const seenPgTapNumbers = new Set();
for (const number of pgTapNumbers) {
  if (seenPgTapNumbers.has(number)) {
    failures.push(`supabase/tests: duplicate pgTAP number ${String(number).padStart(4, '0')}`);
  }
  seenPgTapNumbers.add(number);
}
const highestPgTapNumber = Math.max(0, ...pgTapNumbers);
for (let expected = 1; expected <= highestPgTapNumber; expected += 1) {
  if (!seenPgTapNumbers.has(expected)) {
    failures.push(`supabase/tests: missing pgTAP number ${String(expected).padStart(4, '0')}`);
  }
}

for (const file of pgTapFiles) {
  const rawText = await readFile(file, 'utf8');
  // Avoid counting declarations or assertions appearing only in SQL line
  // comments; this is a lexical guard, not a replacement for pgTAP itself.
  const text = rawText.replace(/^\s*--[^\r\n]*/gm, '');
  const planMatch = text.match(/select\s+plan\((\d+)\)/i);
  if (!planMatch) {
    failures.push(`${relative(root, file)}: pgTAP test is missing a select plan(N) declaration`);
    continue;
  }
  if (!/select\s+\*\s+from\s+finish\s*\(\s*\)/i.test(text)) {
    failures.push(`${relative(root, file)}: pgTAP test is missing select * from finish()`);
  }

  const expected = Number(planMatch[1]);
  let detected = 0;
  for (const name of pgTapAssertionNames) {
    detected += (text.match(new RegExp(`^\\s*select\\s+${name}\\s*\\(`, 'gmi')) ?? []).length;
  }

  if (detected !== expected) {
    failures.push(
      `${relative(root, file)}: pgTAP plan expects ${expected} assertions but static audit detected ${detected}`,
    );
  }
}

const migrationNumbers = sqlFiles
  .map((file) => {
    const match = basename(file).match(/^(\d{4})_/);
    if (!match) {
      failures.push(
        `${relative(root, file)}: migration filename must start with a four-digit sequence`,
      );
      return null;
    }
    return Number(match[1]);
  })
  .filter((value) => value !== null);

const seenMigrationNumbers = new Set();
for (const number of migrationNumbers) {
  if (seenMigrationNumbers.has(number))
    failures.push(
      `supabase/migrations: duplicate migration number ${String(number).padStart(4, '0')}`,
    );
  seenMigrationNumbers.add(number);
}
for (let expected = 1; expected <= Math.max(0, ...migrationNumbers); expected += 1) {
  if (!seenMigrationNumbers.has(expected)) {
    failures.push(
      `supabase/migrations: missing migration number ${String(expected).padStart(4, '0')}`,
    );
  }
}

const combinedMigrations = (await Promise.all(sqlFiles.map((file) => readFile(file, 'utf8')))).join(
  '\n',
);

function latestFunctionBlock(source, signature) {
  const start = source.lastIndexOf(signature);
  if (start < 0) return null;
  const bodyStart = source.indexOf('as $', start);
  if (bodyStart < 0) return null;
  const end = source.indexOf('$;', bodyStart);
  if (end < 0) return null;
  return source.slice(start, end + 3);
}

const latestResearchExport = latestFunctionBlock(
  combinedMigrations,
  'create or replace function public.admin_export_research()',
);
if (!latestResearchExport) {
  failures.push('supabase/migrations: admin_export_research() definition is missing');
} else {
  if (/to_jsonb\s*\(/i.test(latestResearchExport)) {
    failures.push(
      'supabase/migrations: research export must use explicit field allowlists, not to_jsonb(row)',
    );
  }
  for (const key of [
    'helped_or_complicated_text',
    'free_text',
    'other_text',
    'admin_note',
    'email',
  ]) {
    if (new RegExp(`['"]${key}['"]\\s*,`, 'i').test(latestResearchExport)) {
      failures.push(`supabase/migrations: research export exposes forbidden key ${key}`);
    }
  }
}

const latestUserExport = latestFunctionBlock(
  combinedMigrations,
  'create or replace function public.export_my_data()',
);
if (!latestUserExport) {
  failures.push('supabase/migrations: export_my_data() definition is missing');
} else {
  for (const key of [
    'requester_user_id',
    'addressee_user_id',
    'friend_user_id',
    'viewer_user_id',
    'source_user_id',
    'sender_user_id',
    'recipient_user_id',
    'blocker_user_id',
    'blocked_user_id',
  ]) {
    if (new RegExp(`['"]${key}['"]\\s*,`, 'i').test(latestUserExport)) {
      failures.push(`supabase/migrations: personal export exposes raw peer identifier key ${key}`);
    }
  }
  if (!latestUserExport.includes("'myrte-user-export-v5'")) {
    failures.push(
      'supabase/migrations: latest personal export must keep explicit v5 schema marker',
    );
  }
  if (
    !latestUserExport.includes("'blocked_users'") ||
    !latestUserExport.includes('where x.blocker_user_id=v_user_id')
  ) {
    failures.push('supabase/migrations: personal export must include only caller-created blocks');
  }
  for (const technicalKey of [
    'client_request_id',
    'result_client_request_id',
    'result_request_fingerprint',
    'last_client_request_id',
  ]) {
    if (new RegExp(`['"]${technicalKey}['"]\\s*,`, 'i').test(latestUserExport)) {
      failures.push(
        `supabase/migrations: personal export exposes internal idempotency key ${technicalKey}`,
      );
    }
  }
}
const anonFunctionGrant = /grant\s+execute\s+on\s+function[^;]+\bto\s+anon\b/gi;
if (anonFunctionGrant.test(combinedMigrations)) {
  failures.push('supabase/migrations: anon must never receive direct EXECUTE on application RPCs');
}

const privateTableGrant =
  /grant\s+(?:select|insert|update|delete|all)(?:\s*,\s*(?:select|insert|update|delete|all))*\s+on\s+(?:table\s+)?private\.[^;]+\bto\s+(?:authenticated|anon)\b/gi;
if (privateTableGrant.test(combinedMigrations)) {
  failures.push(
    'supabase/migrations: browser roles must never receive direct private-schema table grants',
  );
}

function lastRegexIndex(source, regex) {
  let last = -1;
  for (const match of source.matchAll(regex)) last = match.index ?? last;
  return last;
}

const legacyWeeklyGrant = lastRegexIndex(
  combinedMigrations,
  /grant\s+execute\s+on\s+function\s+public\.submit_weekly_review\s*\(\s*date\s*,\s*text\s*,\s*public\.weekly_change_answer\s*\)\s+to\s+authenticated/gi,
);
const legacyWeeklyRevoke = lastRegexIndex(
  combinedMigrations,
  /revoke\s+(?:all|execute)\s+on\s+function\s+public\.submit_weekly_review\s*\(\s*date\s*,\s*text\s*,\s*public\.weekly_change_answer\s*\)[^;]*\bfrom\b[^;]*\bauthenticated\b/gi,
);
if (legacyWeeklyGrant >= 0 && legacyWeeklyRevoke < legacyWeeklyGrant) {
  failures.push(
    'supabase/migrations: legacy three-argument weekly review RPC is still executable by authenticated',
  );
}

for (const [signature, label] of [
  [
    'send_encouragement\\s*\\(\\s*uuid\\s*,\\s*text\\s*,\\s*uuid\\s*\\)',
    'legacy non-idempotent encouragement RPC',
  ],
  [
    'create_support_request\\s*\\(\\s*uuid\\[\\]\\s*\\)',
    'legacy non-idempotent support-request RPC',
  ],
  [
    'create_spontaneous_session\\s*\\(\\s*uuid\\s*,\\s*timestamptz\\s*,\\s*integer\\s*,\\s*integer\\s*\\)',
    'legacy non-idempotent spontaneous-session RPC',
  ],
]) {
  const grantIndex = lastRegexIndex(
    combinedMigrations,
    new RegExp(
      `grant\\s+execute\\s+on\\s+function\\s+public\\.${signature}\\s+to\\s+authenticated`,
      'gi',
    ),
  );
  const revokeIndex = lastRegexIndex(
    combinedMigrations,
    new RegExp(
      `revoke\\s+(?:all|execute)\\s+on\\s+function\\s+public\\.${signature}[^;]*\\bfrom\\b[^;]*\\bauthenticated\\b`,
      'gi',
    ),
  );
  if (grantIndex >= 0 && revokeIndex < grantIndex) {
    failures.push(`supabase/migrations: ${label} is still executable by authenticated`);
  }
}

const datedTrendGrant = lastRegexIndex(
  combinedMigrations,
  /grant\s+execute\s+on\s+function\s+public\.evaluate_trends\s*\(\s*date\s*\)\s+to\s+authenticated/gi,
);
const datedTrendRevoke = lastRegexIndex(
  combinedMigrations,
  /revoke\s+(?:all|execute)\s+on\s+function\s+public\.evaluate_trends\s*\(\s*date\s*\)[^;]*\bfrom\b[^;]*\bauthenticated\b/gi,
);
if (datedTrendGrant >= 0 && datedTrendRevoke < datedTrendGrant) {
  failures.push('supabase/migrations: authenticated can still choose a dated trend evaluation');
}

const directPushSelectGrant = lastRegexIndex(
  combinedMigrations,
  /grant\s+select\s+on\s+public\.push_subscriptions\s+to\s+authenticated/gi,
);
const guardedPushSelectRevoke = lastRegexIndex(
  combinedMigrations,
  /revoke\s+select\s+on\s+public\.push_subscriptions\s+from\s+authenticated/gi,
);
if (directPushSelectGrant >= 0 && guardedPushSelectRevoke < directPushSelectGrant) {
  failures.push('supabase/migrations: authenticated can read raw push subscription key material');
}

const directSessionGrant = combinedMigrations.lastIndexOf(
  'grant select, insert, update, delete on public.sessions to authenticated',
);
const guardedSessionRevoke = combinedMigrations.lastIndexOf(
  'revoke insert, update, delete on public.sessions from authenticated',
);
if (directSessionGrant >= 0 && guardedSessionRevoke < directSessionGrant) {
  failures.push(
    'supabase/migrations: authenticated retains direct session mutation grants after the latest migration',
  );
}

const directWeeklyGrant = combinedMigrations.lastIndexOf(
  'grant select, insert, update, delete on public.weekly_reviews to authenticated',
);
const guardedWeeklyRevoke = combinedMigrations.lastIndexOf(
  'revoke insert, update, delete on public.weekly_reviews from authenticated',
);
if (directWeeklyGrant >= 0 && guardedWeeklyRevoke < directWeeklyGrant) {
  failures.push(
    'supabase/migrations: authenticated retains direct weekly review mutation grants after the latest migration',
  );
}

const guardedMutationSurfaces = [
  ['profiles', 'revoke insert, update, delete on public.profiles from authenticated'],
  [
    'practice_profiles',
    'revoke insert, update, delete on public.practice_profiles from authenticated',
  ],
  [
    'close_friend_flags',
    'revoke insert, update, delete on public.close_friend_flags from authenticated',
  ],
  ['user_blocks', 'revoke insert, update, delete on public.user_blocks from authenticated'],
  ['activity_types', 'revoke insert, update, delete on public.activity_types from authenticated'],
  [
    'user_activity_preferences',
    'revoke insert, update, delete on public.user_activity_preferences from authenticated',
  ],
  ['sharing_presets', 'revoke insert, update, delete on public.sharing_presets from authenticated'],
  [
    'sharing_person_overrides',
    'revoke insert, update, delete on public.sharing_person_overrides from authenticated',
  ],
  [
    'session_sharing_overrides',
    'revoke insert, update, delete on public.session_sharing_overrides from authenticated',
  ],
  [
    'notification_preferences',
    'revoke insert, update, delete on public.notification_preferences from authenticated',
  ],
  [
    'notification_person_preferences',
    'revoke insert, update, delete on public.notification_person_preferences from authenticated',
  ],
  [
    'push_subscriptions',
    'revoke insert, update, delete on public.push_subscriptions from authenticated',
  ],
];

for (const [table, revokeStatement] of guardedMutationSurfaces) {
  const lastGrant = lastRegexIndex(
    combinedMigrations,
    new RegExp(
      `grant\\s+[^;]*\\b(?:insert|update|delete|all)\\b[^;]*\\bon\\s+(?:table\\s+)?public\\.${table}\\s+to\\s+authenticated`,
      'gi',
    ),
  );
  const lastRevoke = combinedMigrations.lastIndexOf(revokeStatement);
  if (lastGrant >= 0 && lastRevoke < lastGrant) {
    failures.push(
      `supabase/migrations: authenticated may retain direct mutation access on public.${table}`,
    );
  }
}

const guardedReadSurfaces = [
  ['sharing_presets', 'revoke select on public.sharing_presets from authenticated'],
  [
    'sharing_person_overrides',
    'revoke select on public.sharing_person_overrides from authenticated',
  ],
  ['friendships', 'revoke select on public.friendships from authenticated'],
  ['close_friend_flags', 'revoke select on public.close_friend_flags from authenticated'],
  ['user_blocks', 'revoke select on public.user_blocks from authenticated'],
  [
    'session_sharing_overrides',
    'revoke select on public.session_sharing_overrides from authenticated',
  ],
  [
    'notification_preferences',
    'revoke select on public.notification_preferences from authenticated',
  ],
  [
    'notification_person_preferences',
    'revoke select on public.notification_person_preferences from authenticated',
  ],
];

for (const [table, revokeStatement] of guardedReadSurfaces) {
  const lastSelectGrant = lastRegexIndex(
    combinedMigrations,
    new RegExp(`grant\\s+select\\s+on\\s+public\\.${table}\\s+to\\s+authenticated`, 'gi'),
  );
  const lastSelectRevoke = combinedMigrations.lastIndexOf(revokeStatement);
  if (lastSelectGrant >= 0 && lastSelectRevoke < lastSelectGrant) {
    failures.push(
      `supabase/migrations: authenticated may retain direct read access on public.${table}`,
    );
  }
}

function latestFunctionDefinition(qualifiedName) {
  const lower = combinedMigrations.toLowerCase();
  const start = Math.max(
    lower.lastIndexOf(`create or replace function ${qualifiedName}(`),
    lower.lastIndexOf(`create function ${qualifiedName}(`),
  );
  if (start < 0) return '';
  const end = combinedMigrations.indexOf('$;', start);
  return end < 0 ? combinedMigrations.slice(start) : combinedMigrations.slice(start, end + 3);
}

// Depuis 0150, les deux portes de la demande d'ami passent par le même corps privé.
for (const functionName of ['private.request_friendship', 'public.accept_friend_invite']) {
  if (!/pg_advisory_xact_lock/i.test(latestFunctionDefinition(functionName))) {
    failures.push(
      `supabase/migrations: latest ${functionName} must serialize friendship pair creation`,
    );
  }
}

for (const functionName of ['request_friendship_by_handle', 'request_friendship_found']) {
  const definition = latestFunctionDefinition(`public.${functionName}`);
  if (
    !/private\.request_friendship\(auth\.uid\(\)/i.test(definition) ||
    /insert\s+into/i.test(definition)
  ) {
    failures.push(
      `supabase/migrations: public.${functionName} must go through private.request_friendship`,
    );
  }
}

if (
  !/blocker_user_id\s*=\s*v_target_id[\s\S]*blocked_user_id\s*=\s*v_user_id[\s\S]*profile_not_found/i.test(
    latestFunctionDefinition('private.request_friendship'),
  )
) {
  failures.push(
    'supabase/migrations: private.request_friendship must preserve incoming block privacy',
  );
}

const latestInviteAcceptance = latestFunctionDefinition('public.accept_friend_invite');
if (
  !/blocker_user_id\s*=\s*v_invite\.creator_user_id[\s\S]*blocked_user_id\s*=\s*v_user_id[\s\S]*invite_unavailable/i.test(
    latestInviteAcceptance,
  )
) {
  failures.push('supabase/migrations: accept_friend_invite must preserve incoming block privacy');
}

for (const functionName of [
  'set_close_friend',
  'set_person_sharing_override',
  'set_session_sharing_override',
  'set_person_notification_preference',
  'remove_friendship',
  'block_user',
  'respond_friendship',
  'unblock_user',
  'send_encouragement_idempotent',
  'create_support_request_idempotent',
]) {
  const definition = latestFunctionDefinition(`public.${functionName}`);
  if (!definition || !/private\.lock_relationship_pair/i.test(definition)) {
    failures.push(
      `supabase/migrations: latest public.${functionName} must use the relationship pair lock`,
    );
  }
}

for (const file of sqlFiles) {
  const rawText = await readFile(file, 'utf8');
  const text = rawText.replace(/^\s*--[^\r\n]*/gm, '');
  const functionBlocks = [
    ...text.matchAll(/create\s+or\s+replace\s+function[\s\S]*?\$\$\s*;/gi),
  ].map((m) => m[0]);
  for (const block of functionBlocks) {
    if (/security\s+definer/i.test(block) && !/set\s+search_path\s*=/i.test(block)) {
      failures.push(`${relative(root, file)}: SECURITY DEFINER function without fixed search_path`);
    }
  }
  const definerCount = (text.match(/security\s+definer/gi) ?? []).length;
  const revokeFunctionCount = (text.match(/revoke\s+all\s+on\s+function/gi) ?? []).length;
  if (definerCount > revokeFunctionCount) {
    failures.push(
      `${relative(root, file)}: ${definerCount} SECURITY DEFINER functions but only ${revokeFunctionCount} function revokes`,
    );
  }
}

for (const file of files.filter(
  (f) => /\/apps\/(web|admin)\//.test(portablePath(f)) && /\.(ts|tsx|js|jsx)$/.test(f),
)) {
  const text = await readFile(file, 'utf8');
  if (/service[_-]?role/i.test(text))
    failures.push(`${relative(root, file)}: service role reference in browser app`);
  if (/dangerouslySetInnerHTML/.test(text))
    failures.push(`${relative(root, file)}: dangerouslySetInnerHTML is forbidden in browser apps`);
  if (/\beval\s*\(/.test(text))
    failures.push(`${relative(root, file)}: eval() is forbidden in browser apps`);
  if (/\bnew\s+Function\s*\(/.test(text))
    failures.push(`${relative(root, file)}: new Function() is forbidden in browser apps`);

  if (/\bwindow\.open\s*\(/.test(text)) {
    failures.push(
      `${relative(root, file)}: window.open() requires explicit security review; prefer normal links`,
    );
  }

  for (const match of text.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)) {
    const tag = match[0];
    const rel = tag.match(/\brel=["']([^"']+)["']/i)?.[1]?.toLowerCase() ?? '';
    if (!rel.split(/\s+/).includes('noopener') || !rel.split(/\s+/).includes('noreferrer')) {
      failures.push(
        `${relative(root, file)}: target="_blank" link must include rel="noopener noreferrer"`,
      );
    }
  }

  if (/\/cercle\?invite=/.test(text))
    failures.push(
      `${relative(root, file)}: private invite token must use URL fragment, never query string`,
    );
}

let envTracked = false;
try {
  execFileSync('git', ['ls-files', '--error-unmatch', '.env'], { cwd: root, stdio: 'ignore' });
  envTracked = true;
} catch (cause) {
  if (cause && typeof cause === 'object' && 'code' in cause && cause.code === 'ENOENT') {
    envTracked = files.some((file) => relative(root, file) === '.env');
  }
}
if (envTracked) {
  failures.push('.env: real environment file must never be committed');
}

const deploymentConfigs = ['netlify.toml', 'apps/admin/netlify.toml'];
for (const configPath of deploymentConfigs) {
  const config = await readFile(join(root, configPath), 'utf8');
  // Le site unique affiche sa propre démo dans un cadre : « self » lui suffit, jamais plus.
  const framing =
    configPath === 'netlify.toml'
      ? { xfo: 'SAMEORIGIN', csp: 'self' }
      : { xfo: 'DENY', csp: 'none' };
  for (const [, from, to] of config.matchAll(/^from = "([^"]+)"\s*\nto = "([^"]+)"/gm)) {
    if (from.replace(/\/$/, '') === to.replace(/\/$/, '')) {
      failures.push(`${configPath}: redirect ${from} -> ${to} loops forever on Netlify`);
    }
  }
  const requiredSecurityHeaders = [
    'Content-Security-Policy',
    'X-Content-Type-Options = "nosniff"',
    'Referrer-Policy',
    'Permissions-Policy',
    `X-Frame-Options = "${framing.xfo}"`,
    'X-Robots-Tag = "noindex, nofollow, noarchive"',
    'Cross-Origin-Opener-Policy = "same-origin"',
    'Cross-Origin-Resource-Policy = "same-origin"',
    'Strict-Transport-Security',
  ];

  for (const header of requiredSecurityHeaders) {
    if (!config.includes(header)) {
      failures.push(`${configPath}: missing deployment security header ${header}`);
    }
  }

  for (const directive of [
    "object-src 'none'",
    "base-uri 'self'",
    `frame-ancestors '${framing.csp}'`,
    "form-action 'self'",
  ]) {
    if (!config.includes(directive)) {
      failures.push(`${configPath}: CSP missing ${directive}`);
    }
  }

  if (
    !/for\s*=\s*"\/sw\.js"[\s\S]*?Cache-Control\s*=\s*"no-cache, no-store, must-revalidate"/i.test(
      config,
    )
  ) {
    failures.push(`${configPath}: service worker must not be served from stale HTTP cache`);
  }
}

const browserPushPath = join(root, 'apps/web/src/notifications/push-codec.ts');
const browserPush = await readFile(browserPushPath, 'utf8');
if (!browserPush.includes("replace(/\\+/g, '-').replace(/\\//g, '_')")) {
  failures.push(
    'apps/web/src/notifications/push-codec.ts: Base64URL encoding must replace + and / safely',
  );
}

const webServiceWorkerPath = join(root, 'apps/web/src/sw.ts');
const webServiceWorker = await readFile(webServiceWorkerPath, 'utf8');
if (!/value\.startsWith\('\/'\)[\s\S]*value\.startsWith\('\/\/'\)/.test(webServiceWorker)) {
  failures.push('apps/web/src/sw.ts: Push navigation must reject protocol-relative URLs');
}
if (!/candidate\.origin\s*===\s*self\.location\.origin/.test(webServiceWorker)) {
  failures.push('apps/web/src/sw.ts: Push navigation must enforce same-origin targets');
}

const supabaseConfig = await readFile(join(root, 'supabase/config.toml'), 'utf8');
if (!/\[functions\.send-notifications\][\s\S]*verify_jwt\s*=\s*false/i.test(supabaseConfig)) {
  failures.push(
    'supabase/config.toml: send-notifications must use its dedicated worker secret auth',
  );
}

// Appelées par le navigateur avec la clé publique, qui n'est pas un JWT : la passerelle les refuserait.
for (const name of ['waitlist', 'install-event']) {
  if (
    !new RegExp(`\\[functions\\.${name}\\]\\s*(#.*\\s*)*verify_jwt\\s*=\\s*false`).test(
      supabaseConfig,
    )
  ) {
    failures.push(
      `supabase/config.toml: ${name} must set verify_jwt = false (public key is not a JWT)`,
    );
  }
  const source = await readFile(join(root, `supabase/functions/${name}/index.ts`), 'utf8');
  if (!/access-control-allow-headers': '[^']*x-client-info/.test(source)) {
    failures.push(
      `supabase/functions/${name}: CORS must allow x-client-info (sent by supabase-js)`,
    );
  }
}

if (!/^enable_confirmations\s*=\s*true/m.test(supabaseConfig)) {
  failures.push('supabase/config.toml: account creation must require e-mail confirmation');
}

if (
  !/\[auth\.mfa\.totp\]\s*enroll_enabled\s*=\s*true\s*verify_enabled\s*=\s*true/.test(
    supabaseConfig,
  )
) {
  failures.push('supabase/config.toml: TOTP must stay enabled (admin access in production)');
}
const productionConfig = supabaseConfig.split('[remotes.production]')[1] ?? '';
if (
  !/^site_url\s*=\s*"https:/m.test(productionConfig) ||
  !/^additional_redirect_urls\s*=\s*\["https:/m.test(productionConfig) ||
  /localhost|127\.0\.0\.1/.test(productionConfig)
) {
  failures.push('supabase/config.toml: [remotes.production] must override local auth URLs');
}

const pushWorkerPath = join(root, 'supabase/functions/send-notifications/index.ts');
const pushWorker = await readFile(pushWorkerPath, 'utf8');
if (!/request\.method\s*!==\s*'POST'/.test(pushWorker)) {
  failures.push('supabase/functions/send-notifications: worker must reject non-POST requests');
}
if (!/x-myrte-worker-secret/i.test(pushWorker)) {
  failures.push('supabase/functions/send-notifications: worker secret header check missing');
}
if (
  !/JSON\.stringify\(\{\s*category:\s*job\.category,\s*url:\s*routeFor\(job\.category\)\s*\}\)/s.test(
    pushWorker,
  )
) {
  failures.push(
    'supabase/functions/send-notifications: Push payload must stay limited to category + internal URL',
  );
}
for (const forbidden of [
  'why_text',
  'goal_text',
  'helped_or_complicated_text',
  'free_text',
  'feeling',
  'reason_text',
  'note_text',
]) {
  if (pushWorker.includes(forbidden)) {
    failures.push(
      `supabase/functions/send-notifications: forbidden personal field referenced in Push worker: ${forbidden}`,
    );
  }
}

const seed = await readFile(join(root, 'supabase/seed.sql'), 'utf8');
if (!/PTEST0[1-8]/.test(seed))
  failures.push('supabase/seed.sql: expected PTEST01–PTEST08 synthetic participants');
if (/@(gmail|outlook|yahoo|icloud|hotmail)\./i.test(seed))
  failures.push('supabase/seed.sql: public email provider found; seed must remain synthetic');

const envExample = await readFile(join(root, '.env.example'), 'utf8');
if (/service[_-]?role/i.test(envExample))
  failures.push('.env.example: service role must not be exposed to Vite/browser env');

const dbTypes = await readFile(join(root, 'packages/database/src/database.types.ts'), 'utf8');
if (/export\\s+type\\s+Database\\s*=\\s*Record\\s*<\\s*string\\s*,\\s*never\\s*>/.test(dbTypes)) {
  failures.push(
    'packages/database/src/database.types.ts: placeholder detected; run pnpm db:types against local Supabase before validating',
  );
}

if (failures.length) {
  console.error('Static audit failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(
  `Static audit passed (${sqlFiles.length} migrations, ${pgTapFiles.length} pgTAP files checked).`,
);
