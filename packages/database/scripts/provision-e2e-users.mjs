import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { validateLocalSupabasePair } from './local-supabase-url.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');
const envPath = resolve(repoRoot, '.env');

function parseEnv(text) {
  const values = new Map();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const separator = line.indexOf('=');
    if (separator < 1) continue;

    const rawKey = line.slice(0, separator).trim();
    const key = rawKey.startsWith('export ') ? rawKey.slice(7).trim() : rawKey;
    let value = line.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values.set(key, value);
  }

  return values;
}

function parseStatusEnv(text) {
  const values = new Map();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const separator = line.indexOf('=');
    if (separator < 1) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values.set(key, value);
  }

  return values;
}

function fail(message) {
  console.error(`[ERREUR] ${message}`);
  process.exit(1);
}

if (!existsSync(envPath)) {
  fail('.env est absent à la racine du repo.');
}

// Provisioning may be called directly, outside the Windows E2E gate.
// Enforce the same fail-closed environment checks before any admin mutation.
try {
  execFileSync(process.execPath, [resolve(repoRoot, 'scripts/check-e2e-env.mjs')], {
    cwd: repoRoot,
    stdio: ['ignore', 'ignore', 'pipe'],
  });
} catch (error) {
  if (error.stderr) process.stderr.write(error.stderr);
  fail('Précontrôle E2E refusé : aucun compte synthétique n’a été modifié.');
}

const env = parseEnv(readFileSync(envPath, 'utf8'));
const credentials = {
  web: {
    userId: '00000000-0000-4000-8000-000000000001',
    email: env.get('MYRTE_E2E_EMAIL') ?? '',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
  friendPeer: {
    userId: '00000000-0000-4000-8000-000000000002',
    email: 'ptest02@myrte.local',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
  admin: {
    userId: '90000000-0000-4000-8000-000000000001',
    email: env.get('MYRTE_ADMIN_E2E_EMAIL') ?? '',
    password: env.get('MYRTE_ADMIN_E2E_PASSWORD') ?? '',
  },
  studyParticipant: {
    userId: '00000000-0000-4000-8000-000000000003',
    email: 'ptest03@myrte.local',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
  socialRequester: {
    userId: '00000000-0000-4000-8000-000000000004',
    email: 'ptest04@myrte.local',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
  socialRecipient: {
    userId: '00000000-0000-4000-8000-000000000005',
    email: 'ptest05@myrte.local',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
  blocker: {
    userId: '00000000-0000-4000-8000-000000000006',
    email: 'ptest06@myrte.local',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
  blockedPeer: {
    userId: '00000000-0000-4000-8000-000000000007',
    email: 'ptest07@myrte.local',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
  onboardingPending: {
    userId: '00000000-0000-4000-8000-000000000008',
    email: 'ptest08@myrte.local',
    password: env.get('MYRTE_E2E_PASSWORD') ?? '',
  },
};

for (const [name, account] of Object.entries(credentials)) {
  if (!account.email.trim()) fail(`${name}: email E2E manquant dans .env`);
  if (!account.password.trim()) fail(`${name}: mot de passe E2E manquant dans .env`);
  if (account.password.length < 8) fail(`${name}: utilisez un mot de passe E2E d'au moins 8 caractères`);
}

let statusOutput = '';
try {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
  statusOutput = execFileSync(
    pnpm,
    ['exec', 'supabase', 'status', '-o', 'env'],
    { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
} catch {
  fail('Supabase local ne répond pas. Lancez d’abord pnpm db:start.');
}

const localEnv = parseStatusEnv(statusOutput);
const supabaseUrl = localEnv.get('API_URL') ?? env.get('VITE_SUPABASE_URL') ?? '';
const serviceRoleKey = localEnv.get('SERVICE_ROLE_KEY') ?? '';

try {
  validateLocalSupabasePair(supabaseUrl, env.get('VITE_SUPABASE_URL') ?? '');
} catch (error) {
  fail(error.message);
}
if (!serviceRoleKey) {
  fail('SERVICE_ROLE_KEY locale introuvable via supabase status.');
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

// Verify every seed identity before changing any account. Otherwise a missing
// later fixture could leave earlier credentials partially rewritten.
for (const [name, account] of Object.entries(credentials)) {
  const { data: existing, error: readError } = await supabase.auth.admin.getUserById(account.userId);
  if (readError || !existing?.user || existing.user.id !== account.userId
    || existing.user.email?.toLowerCase() !== account.email.toLowerCase()) {
    fail(`${name}: identité synthétique seedée ${account.userId} absente ou incohérente. Exécutez pnpm db:reset avant le provisioning E2E.`);
  }
}

for (const [name, account] of Object.entries(credentials)) {
  const { error: updateError } = await supabase.auth.admin.updateUserById(account.userId, {
    email: account.email,
    password: account.password,
    email_confirm: true,
  });
  if (updateError) {
    fail(`${name}: impossible de rendre l'identité synthétique login-capable (${updateError.message})`);
  }
}

const resetOnboardingUserId = credentials.onboardingPending.userId;

const { error: preferencesResetError } = await supabase
  .from('user_activity_preferences')
  .delete()
  .eq('user_id', resetOnboardingUserId);
if (preferencesResetError) {
  fail(`onboardingPending: impossible de réinitialiser les activités (${preferencesResetError.message})`);
}

const { error: practiceResetError } = await supabase
  .from('practice_profiles')
  .delete()
  .eq('user_id', resetOnboardingUserId);
if (practiceResetError) {
  fail(`onboardingPending: impossible de réinitialiser le profil de pratique (${practiceResetError.message})`);
}

const { error: profileResetError } = await supabase
  .from('profiles')
  .update({
    display_name: 'Sam Test',
    social_handle: null,
    onboarding_completed_at: null,
  })
  .eq('user_id', resetOnboardingUserId);
if (profileResetError) {
  fail(`onboardingPending: impossible de remettre l'onboarding en attente (${profileResetError.message})`);
}

const { error: reverseBlockResetError } = await supabase
  .from('user_blocks')
  .delete()
  .eq('blocker_user_id', credentials.blockedPeer.userId)
  .eq('blocked_user_id', credentials.blocker.userId);
if (reverseBlockResetError) {
  fail(`blockedPair: impossible de nettoyer le blocage inverse (${reverseBlockResetError.message})`);
}

const { error: blockedPairResetError } = await supabase
  .from('user_blocks')
  .upsert({
    blocker_user_id: credentials.blocker.userId,
    blocked_user_id: credentials.blockedPeer.userId,
  }, {
    onConflict: 'blocker_user_id,blocked_user_id',
  });
if (blockedPairResetError) {
  fail(`blockedPair: impossible de restaurer PTEST06 → PTEST07 (${blockedPairResetError.message})`);
}

for (const [requester, addressee] of [
  [credentials.web.userId, credentials.friendPeer.userId],
  [credentials.friendPeer.userId, credentials.web.userId],
]) {
  const { error: friendPairCleanupError } = await supabase
    .from('friendships')
    .delete()
    .eq('requester_user_id', requester)
    .eq('addressee_user_id', addressee);
  if (friendPairCleanupError) {
    fail(`friendPair: impossible de nettoyer PTEST01/PTEST02 (${friendPairCleanupError.message})`);
  }
}

for (const [blocker, blocked] of [
  [credentials.web.userId, credentials.friendPeer.userId],
  [credentials.friendPeer.userId, credentials.web.userId],
]) {
  const { error: friendPairBlockCleanupError } = await supabase
    .from('user_blocks')
    .delete()
    .eq('blocker_user_id', blocker)
    .eq('blocked_user_id', blocked);
  if (friendPairBlockCleanupError) {
    fail(`friendPair: impossible de nettoyer les blocages PTEST01/PTEST02 (${friendPairBlockCleanupError.message})`);
  }
}

console.log('Comptes E2E locaux provisionnés sur les identités synthétiques seedées.');
console.log('- web : PTEST01');
console.log('- friend peer : PTEST02');
console.log('- study participant : PTEST03');
console.log('- admin : research-admin');
console.log('- social requester : PTEST04');
console.log('- social recipient : PTEST05');
console.log('- blocker : PTEST06');
console.log('- blocked peer : PTEST07');
console.log('- onboarding pending : PTEST08 (réinitialisé à chaque provisioning)');
