import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import process from 'node:process';

const root = new URL('../', import.meta.url).pathname;
const failures = [];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', 'playwright-report', 'test-results'].includes(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(path));
    else out.push(path);
  }
  return out;
}

const files = await walk(root);
const sqlFiles = files.filter((f) => f.includes('/supabase/migrations/') && f.endsWith('.sql')).sort();


const combinedMigrations = (await Promise.all(sqlFiles.map((file) => readFile(file, 'utf8')))).join('\n');
const directSessionGrant = combinedMigrations.lastIndexOf('grant select, insert, update, delete on public.sessions to authenticated');
const guardedSessionRevoke = combinedMigrations.lastIndexOf('revoke insert, update, delete on public.sessions from authenticated');
if (directSessionGrant >= 0 && guardedSessionRevoke < directSessionGrant) {
  failures.push('supabase/migrations: authenticated retains direct session mutation grants after the latest migration');
}

const directWeeklyGrant = combinedMigrations.lastIndexOf('grant select, insert, update, delete on public.weekly_reviews to authenticated');
const guardedWeeklyRevoke = combinedMigrations.lastIndexOf('revoke insert, update, delete on public.weekly_reviews from authenticated');
if (directWeeklyGrant >= 0 && guardedWeeklyRevoke < directWeeklyGrant) {
  failures.push('supabase/migrations: authenticated retains direct weekly review mutation grants after the latest migration');
}

const guardedMutationSurfaces = [
  ['profiles', 'revoke insert, update, delete on public.profiles from authenticated'],
  ['practice_profiles', 'revoke insert, update, delete on public.practice_profiles from authenticated'],
  ['close_friend_flags', 'revoke insert, update, delete on public.close_friend_flags from authenticated'],
  ['user_blocks', 'revoke insert, update, delete on public.user_blocks from authenticated'],
  ['activity_types', 'revoke insert, update, delete on public.activity_types from authenticated'],
  ['user_activity_preferences', 'revoke insert, update, delete on public.user_activity_preferences from authenticated'],
  ['sharing_person_overrides', 'revoke insert, update, delete on public.sharing_person_overrides from authenticated'],
  ['session_sharing_overrides', 'revoke insert, update, delete on public.session_sharing_overrides from authenticated'],
  ['notification_preferences', 'revoke insert, update, delete on public.notification_preferences from authenticated'],
  ['notification_person_preferences', 'revoke insert, update, delete on public.notification_person_preferences from authenticated'],
];

for (const [table, revokeStatement] of guardedMutationSurfaces) {
  const lastGrant = combinedMigrations.lastIndexOf(`on public.${table} to authenticated`);
  const lastRevoke = combinedMigrations.lastIndexOf(revokeStatement);
  if (lastGrant >= 0 && lastRevoke < lastGrant) {
    failures.push(`supabase/migrations: authenticated may retain direct mutation access on public.${table}`);
  }
}

for (const file of sqlFiles) {
  const text = await readFile(file, 'utf8');
  const functionBlocks = [...text.matchAll(/create\s+or\s+replace\s+function[\s\S]*?\$\$\s*;/gi)].map((m) => m[0]);
  for (const block of functionBlocks) {
    if (/security\s+definer/i.test(block) && !/set\s+search_path\s*=/i.test(block)) {
      failures.push(`${relative(root, file)}: SECURITY DEFINER function without fixed search_path`);
    }
  }
  const definerCount = (text.match(/security\s+definer/gi) ?? []).length;
  const revokeFunctionCount = (text.match(/revoke\s+all\s+on\s+function/gi) ?? []).length;
  if (definerCount > revokeFunctionCount) {
    failures.push(`${relative(root, file)}: ${definerCount} SECURITY DEFINER functions but only ${revokeFunctionCount} function revokes`);
  }
}

for (const file of files.filter((f) => /\/apps\/(web|admin)\//.test(f) && /\.(ts|tsx|js|jsx)$/.test(f))) {
  const text = await readFile(file, 'utf8');
  if (/service[_-]?role/i.test(text)) failures.push(`${relative(root, file)}: service role reference in browser app`);
}

const seed = await readFile(join(root, 'supabase/seed.sql'), 'utf8');
if (!/PTEST0[1-8]/.test(seed)) failures.push('supabase/seed.sql: expected PTEST01–PTEST08 synthetic participants');
if (/@(gmail|outlook|yahoo|icloud|hotmail)\./i.test(seed)) failures.push('supabase/seed.sql: public email provider found; seed must remain synthetic');

const envExample = await readFile(join(root, '.env.example'), 'utf8');
if (/service[_-]?role/i.test(envExample)) failures.push('.env.example: service role must not be exposed to Vite/browser env');

if (failures.length) {
  console.error('Static audit failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`Static audit passed (${sqlFiles.length} migrations checked).`);
