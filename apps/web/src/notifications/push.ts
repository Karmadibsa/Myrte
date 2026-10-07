import { registerPushSubscription, revokePushSubscription } from '@myrte/database';
import { supabase } from '../lib/supabase';

export function urlBase64ToUint8Array(value: string) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

export function bytesToBase64Url(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function pushSupportState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported' as const;
  return Notification.permission;
}

export async function getBrowserPushSubscription() {
  if (!('serviceWorker' in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

export async function enableBrowserPush(vapidPublicKey: string) {
  if (pushSupportState() === 'unsupported') throw new Error('push_unsupported');
  if (!vapidPublicKey) throw new Error('vapid_public_key_missing');

  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) throw new Error('push_service_worker_unavailable');

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return { permission, subscription: null };

  const existing = await registration.pushManager.getSubscription();
  const subscription = existing ?? await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
  });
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
  return { permission, subscription };
}

export async function disableBrowserPush() {
  const subscription = await getBrowserPushSubscription();
  if (!subscription) return true;
  const result = await revokePushSubscription(supabase, subscription.endpoint);
  if (result.error) throw result.error;
  await subscription.unsubscribe();
  return true;
}

export async function detachBrowserPushForSignOut() {
  const subscription = await getBrowserPushSubscription();
  if (!subscription) return { remoteRevoked: true, browserUnsubscribed: true };

  const remote = await revokePushSubscription(supabase, subscription.endpoint);
  let browserUnsubscribed = false;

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
