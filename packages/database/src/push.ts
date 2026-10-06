import type { SupabaseClient } from '@supabase/supabase-js';

export type PushSubscriptionInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgentSummary?: string | null;
};

export async function registerPushSubscription(client: SupabaseClient, input: PushSubscriptionInput) {
  return client.rpc('register_push_subscription', {
    p_endpoint: input.endpoint,
    p_p256dh: input.p256dh,
    p_auth: input.auth,
    p_user_agent_summary: input.userAgentSummary ?? null,
  });
}

export async function revokePushSubscription(client: SupabaseClient, endpoint: string) {
  return client.rpc('revoke_push_subscription', { p_endpoint: endpoint });
}

export async function revokeAllPushSubscriptions(client: SupabaseClient) {
  return client.rpc('revoke_all_push_subscriptions');
}

export async function getOwnPushSubscriptions(client: SupabaseClient) {
  return client.from('push_subscriptions')
    .select('id,endpoint,user_agent_summary,created_at,last_validated_at,revoked_at')
    .is('revoked_at', null)
    .order('created_at', { ascending: false });
}
