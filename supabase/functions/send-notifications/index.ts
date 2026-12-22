import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import webpush from 'npm:web-push@3.6.7';
import { serverKey } from '../_shared/server-key.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = serverKey();
const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? '';
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const workerSecret = Deno.env.get('NOTIFICATION_WORKER_SECRET') ?? '';
const appVersion = Deno.env.get('MYRTE_APP_VERSION') ?? null;

if (vapidSubject && vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Job = {
  job_id: string;
  claim_token: string;
  user_id: string;
  category: string;
  due_at: string;
};

type SubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

function routeFor(category: string) {
  if (category === 'session_reminder') return '/semaine';
  if (category === 'weekly_review_reminder') return '/suivi/bilans';
  if (category === 'encouragement_received') return '/accueil';
  return '/cercle';
}

function pushStatusCode(error: unknown) {
  if (typeof error !== 'object' || !error || !('statusCode' in error)) return 0;
  return Number((error as { statusCode?: number }).statusCode) || 0;
}

function isTransientPushFailure(statusCode: number) {
  return (
    statusCode === 0 ||
    statusCode === 408 ||
    statusCode === 425 ||
    statusCode === 429 ||
    statusCode >= 500
  );
}

async function recordWorkerEvent(
  severity: 'info' | 'warning' | 'error' | 'critical',
  errorCode: string,
  stage: string,
  extra?: { count?: number; statusCode?: number },
) {
  const metadata: Record<string, string | number> = { stage };
  if (typeof extra?.count === 'number') metadata.count = extra.count;
  if (typeof extra?.statusCode === 'number') metadata.status_code = extra.statusCode;

  await supabase.rpc('record_technical_event', {
    p_severity: severity,
    p_source: 'notification_worker',
    p_error_code: errorCode,
    p_app_version: appVersion,
    p_metadata: metadata,
  });
}

async function timingSafeSecretEquals(provided: string | null, expected: string): Promise<boolean> {
  if (!provided || !expected) return false;
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const a = new Uint8Array(providedHash);
  const b = new Uint8Array(expectedHash);
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'POST' },
    });
  }

  if (!(await timingSafeSecretEquals(request.headers.get('x-myrte-worker-secret'), workerSecret))) {
    return new Response('Unauthorized', { status: 401 });
  }

  if (!supabaseUrl || !serviceRoleKey || !vapidSubject || !vapidPublicKey || !vapidPrivateKey) {
    return new Response('Worker not configured', { status: 503 });
  }

  const { error: releaseError } = await supabase.rpc('release_stale_notification_jobs', {
    p_older_than_minutes: 10,
  });
  if (releaseError) {
    await recordWorkerEvent('error', 'release_stale_failed', 'release_stale');
    return Response.json(
      { error: 'release_stale_failed', stage: 'release_stale' },
      { status: 500 },
    );
  }

  // Retraits d'étude sans choix depuis 30 jours : suppression des réponses (arbitrage #8).
  const { error: purgeError } = await supabase.rpc('purge_unanswered_study_withdrawals');
  if (purgeError) {
    await recordWorkerEvent('warning', 'withdrawal_purge_failed', 'withdrawal_purge');
  }

  const { data: scheduled, error: scheduleError } = await supabase.rpc(
    'schedule_weekly_review_reminders',
    {
      p_weeks_ahead: 2,
    },
  );
  if (scheduleError) {
    await recordWorkerEvent('error', 'weekly_schedule_failed', 'schedule_weekly_reviews');
    return Response.json(
      { error: 'weekly_schedule_failed', stage: 'schedule_weekly_reviews' },
      { status: 500 },
    );
  }

  const { data: jobs, error: claimError } = await supabase.rpc('claim_due_notification_jobs', {
    p_limit: 50,
  });
  if (claimError) {
    await recordWorkerEvent('error', 'claim_jobs_failed', 'claim');
    return Response.json({ error: 'claim_jobs_failed', stage: 'claim' }, { status: 500 });
  }

  const summary = {
    scheduledWeeklyReviewReminders: Number(scheduled ?? 0),
    claimed: 0,
    suppressed: 0,
    sent: 0,
    retried: 0,
    cancelled: 0,
    failed: 0,
    revokedSubscriptions: 0,
    workerErrors: 0,
  };

  async function retry(job: Job, errorCode: string) {
    const { data, error } = await supabase.rpc('retry_notification_job', {
      p_job_id: job.job_id,
      p_claim_token: job.claim_token,
      p_error_code: errorCode,
    });

    if (error) {
      summary.workerErrors += 1;
      return;
    }

    if (data === 'pending') summary.retried += 1;
    else summary.failed += 1;
  }

  async function cancel(job: Job, errorCode: string) {
    const { data, error } = await supabase.rpc('cancel_notification_job', {
      p_job_id: job.job_id,
      p_claim_token: job.claim_token,
      p_error_code: errorCode,
    });

    if (error) {
      summary.workerErrors += 1;
      return;
    }

    if (data) summary.cancelled += 1;
  }

  for (const job of (jobs ?? []) as Job[]) {
    summary.claimed += 1;

    const { data: deliverable, error: deliverableError } = await supabase.rpc(
      'notification_job_still_deliverable',
      {
        p_job_id: job.job_id,
        p_claim_token: job.claim_token,
      },
    );

    if (deliverableError) {
      await retry(job, 'delivery_guard_failed');
      continue;
    }

    if (!deliverable) {
      summary.suppressed += 1;
      continue;
    }

    const { data: subscriptions, error: subscriptionError } = await supabase
      .from('push_subscriptions')
      .select('endpoint,p256dh,auth')
      .eq('user_id', job.user_id)
      .is('revoked_at', null);

    if (subscriptionError) {
      await retry(job, 'subscription_lookup_failed');
      continue;
    }

    const activeSubscriptions = (subscriptions ?? []) as SubscriptionRow[];
    if (activeSubscriptions.length === 0) {
      await cancel(job, 'no_active_subscription');
      continue;
    }

    let delivered = false;
    let sawTransientFailure = false;
    let sawTerminalFailure = false;
    let revokedDuringAttempt = 0;

    for (const subscription of activeSubscriptions) {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify({ category: job.category, url: routeFor(job.category) }),
        );
        delivered = true;
      } catch (error) {
        const statusCode = pushStatusCode(error);

        if (statusCode === 404 || statusCode === 410) {
          const { error: revokeError } = await supabase
            .from('push_subscriptions')
            .update({ revoked_at: new Date().toISOString() })
            .eq('endpoint', subscription.endpoint)
            .eq('user_id', job.user_id);

          if (revokeError) summary.workerErrors += 1;
          else {
            revokedDuringAttempt += 1;
            summary.revokedSubscriptions += 1;
          }
          continue;
        }

        if (isTransientPushFailure(statusCode)) {
          sawTransientFailure = true;
        } else {
          sawTerminalFailure = true;
        }
      }
    }

    if (delivered) {
      const { error } = await supabase.rpc('complete_notification_job', {
        p_job_id: job.job_id,
        p_claim_token: job.claim_token,
        p_success: true,
        p_error_code: null,
      });
      if (error) summary.workerErrors += 1;
      else summary.sent += 1;
      continue;
    }

    if (sawTransientFailure) {
      await retry(job, 'push_transient_failure');
      continue;
    }

    if (!sawTerminalFailure && revokedDuringAttempt === activeSubscriptions.length) {
      await cancel(job, 'all_subscriptions_revoked');
      continue;
    }

    const { error } = await supabase.rpc('complete_notification_job', {
      p_job_id: job.job_id,
      p_claim_token: job.claim_token,
      p_success: false,
      p_error_code: 'push_terminal_failure',
    });
    if (error) summary.workerErrors += 1;
    else summary.failed += 1;
  }

  if (summary.workerErrors > 0) {
    await recordWorkerEvent('warning', 'partial_worker_errors', 'delivery_loop', {
      count: summary.workerErrors,
    });
  }

  return Response.json(summary);
});
