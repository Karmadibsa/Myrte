import { registerPushSubscription, revokePushSubscription } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { bytesToBase64Url, urlBase64ToUint8Array } from './push-codec';

export function pushSupportState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    return 'unsupported' as const;
  return Notification.permission;
}

export async function getBrowserPushSubscription() {
  if (!('serviceWorker' in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

async function assertPushAccount(expectedUserId: string, expectedAccessToken?: string) {
  const { data, error } = await supabase.auth.getSession();
  if (
    !expectedUserId ||
    error ||
    data.session?.user.id !== expectedUserId ||
    (expectedAccessToken !== undefined && data.session?.access_token !== expectedAccessToken)
  ) {
    throw new Error('push_account_changed');
  }
}

export async function enableBrowserPush(
  vapidPublicKey: string,
  expectedUserId: string,
  expectedAccessToken?: string,
) {
  if (pushSupportState() === 'unsupported') throw new Error('push_unsupported');
  if (!vapidPublicKey) throw new Error('vapid_public_key_missing');
  await assertPushAccount(expectedUserId, expectedAccessToken);

  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) throw new Error('push_service_worker_unavailable');

  // Permission requests can leave this tab suspended while Auth changes.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return { permission, subscription: null };
  await assertPushAccount(expectedUserId, expectedAccessToken);

  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    }));
  try {
    await assertPushAccount(expectedUserId, expectedAccessToken);
  } catch (cause) {
    // Only undo a subscription that this request itself created; a pre-
    // existing browser subscription could belong to another signed-in user.
    if (!existing) await subscription.unsubscribe().catch(() => {});
    throw cause;
  }
  const key = subscription.getKey('p256dh');
  const auth = subscription.getKey('auth');
  if (!key || !auth) throw new Error('push_keys_missing');

  const result = await registerPushSubscription(supabase, {
    endpoint: subscription.endpoint,
    p256dh: bytesToBase64Url(key),
    auth: bytesToBase64Url(auth),
    userAgentSummary: navigator.userAgent.slice(0, 200),
  });
  if (result.error) throw result.error;
  // Registration can resolve after another login, even for the same UID.
  // Never expose a success state for an Auth session that no longer exists.
  await assertPushAccount(expectedUserId, expectedAccessToken);
  return { permission, subscription };
}

export async function disableBrowserPush(expectedUserId?: string, expectedAccessToken?: string) {
  if (expectedUserId) await assertPushAccount(expectedUserId, expectedAccessToken);
  const subscription = await getBrowserPushSubscription();
  if (expectedUserId) await assertPushAccount(expectedUserId, expectedAccessToken);
  if (!subscription) return true;
  const result = await revokePushSubscription(supabase, subscription.endpoint);
  if (result.error) throw result.error;
  // A newer login might now own the browser subscription.
  if (expectedUserId) await assertPushAccount(expectedUserId, expectedAccessToken);
  await subscription.unsubscribe();
  return true;
}

export async function detachBrowserPushForSignOut() {
  const subscription = await getBrowserPushSubscription();
  if (!subscription) return { remoteRevoked: true, browserUnsubscribed: true };

  const remote = await revokePushSubscription(supabase, subscription.endpoint);
  let browserUnsubscribed: boolean;

  try {
    browserUnsubscribed = await subscription.unsubscribe();
  } catch {
    browserUnsubscribed = false;
  }

  return {
    remoteRevoked: !remote.error,
    browserUnsubscribed,
  };
}
