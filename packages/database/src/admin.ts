import type { SupabaseClient } from '@supabase/supabase-js';

export type AdminRole = 'researcher_admin' | 'technical_admin';

export async function getMyAdminRoles(client: SupabaseClient): Promise<{
  roles: AdminRole[];
  error: Error | null;
}> {
  const { data, error } = await client.rpc('get_my_admin_roles');
  if (error) return { roles: [], error };
  const roles = Array.isArray(data)
    ? data.filter(
        (value): value is AdminRole => value === 'researcher_admin' || value === 'technical_admin',
      )
    : [];
  return { roles, error: null };
}
