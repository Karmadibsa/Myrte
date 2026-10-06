import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import webpush from 'npm:web-push@3.6.7';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? '';
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const workerSecret = Deno.env.get('NOTIFICATION_WORKER_SECRET') ?? '';

if (vapidSubject && vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

type Job = { job_id:string; claim_token:string; user_id:string; category:string; due_at:string };
type SubscriptionRow = { endpoint:string; p256dh:string; auth:string };

function routeFor(category:string){
  if(category==='session_reminder')return '/semaine';
  if(category==='weekly_review_reminder')return '/suivi/bilans';
  return '/cercle';
}

Deno.serve(async (request) => {
  if (!workerSecret || request.headers.get('x-myrte-worker-secret') !== workerSecret) return new Response('Unauthorized',{status:401});
  if (!supabaseUrl || !serviceRoleKey || !vapidSubject || !vapidPublicKey || !vapidPrivateKey) return new Response('Worker not configured',{status:503});

  await supabase.rpc('release_stale_notification_jobs',{p_older_than_minutes:10});
  const { data: jobs, error: claimError } = await supabase.rpc('claim_due_notification_jobs',{p_limit:50});
  if(claimError)return Response.json({error:claimError.message},{status:500});

  const summary={claimed:0,sent:0,failed:0,revokedSubscriptions:0};
  for(const job of (jobs??[]) as Job[]){
    summary.claimed += 1;
    const { data: subscriptions, error: subscriptionError } = await supabase
      .from('push_subscriptions')
      .select('endpoint,p256dh,auth')
      .eq('user_id',job.user_id)
      .is('revoked_at',null);
    if(subscriptionError){
      await supabase.rpc('complete_notification_job',{p_job_id:job.job_id,p_claim_token:job.claim_token,p_success:false,p_error_code:'subscription_lookup_failed'});
      summary.failed += 1; continue;
    }

    let delivered=false;
    for(const subscription of (subscriptions??[]) as SubscriptionRow[]){
      try{
        await webpush.sendNotification({
          endpoint:subscription.endpoint,
          keys:{p256dh:subscription.p256dh,auth:subscription.auth},
        },JSON.stringify({category:job.category,url:routeFor(job.category)}));
        delivered=true;
      }catch(error){
        const statusCode=typeof error==='object'&&error&&'statusCode' in error?Number((error as {statusCode?:number}).statusCode):0;
        if(statusCode===404||statusCode===410){
          await supabase.from('push_subscriptions').update({revoked_at:new Date().toISOString()}).eq('endpoint',subscription.endpoint).eq('user_id',job.user_id);
          summary.revokedSubscriptions += 1;
        }
      }
    }
    await supabase.rpc('complete_notification_job',{
      p_job_id:job.job_id,p_claim_token:job.claim_token,p_success:delivered,p_error_code:delivered?null:'no_delivery',
    });
    if(delivered)summary.sent += 1;else summary.failed += 1;
  }
  return Response.json(summary);
});
