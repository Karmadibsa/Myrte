begin;
select plan(9);

select function_privs_are(
  'public','record_technical_event',
  array['text','text','text','text','jsonb'],
  'authenticated',
  array[]::text[],
  'browser users cannot create technical events'
);

select function_privs_are(
  'public','record_technical_event',
  array['text','text','text','text','jsonb'],
  'service_role',
  array['EXECUTE'],
  'service role can create technical events'
);

set local role service_role;
set local request.jwt.claim.role='service_role';

select lives_ok(
  $$select public.record_technical_event(
    'error',
    'notification_worker',
    'claim_failed',
    'test',
    '{"stage":"claim","status_code":500}'::jsonb
  )$$,
  'service worker can record privacy-safe technical event'
);

select throws_ok(
  $$select public.record_technical_event(
    'error',
    'notification_worker',
    'bad_metadata',
    'test',
    '{"unexpected":"forbidden"}'::jsonb
  )$$,
  '23514',
  'technical_metadata_key_not_allowed',
  'technical event metadata rejects unapproved keys'
);

reset role;

set local role authenticated;
set local request.jwt.claims='{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$select * from public.admin_recent_technical_events(20)$$,
  '42501',
  'admin_forbidden',
  'researcher admin cannot inspect technical events'
);

set local request.jwt.claims='{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$select * from public.admin_recent_technical_events(20)$$,
  'technical admin can inspect technical events'
);

select ok(
  exists(
    select 1
    from public.admin_recent_technical_events(20)
    where source='notification_worker'
      and error_code='claim_failed'
      and resolved_at is null
  ),
  'technical admin projection exposes generic unresolved event'
);

select lives_ok(
  $$select public.admin_resolve_technical_event(
    (select event_id
     from public.admin_recent_technical_events(20)
     where source='notification_worker'
       and error_code='claim_failed'
     limit 1)
  )$$,
  'technical admin can resolve event'
);

reset role;

select ok(
  exists(
    select 1
    from private.admin_audit_log
    where admin_user_id='90000000-0000-4000-8000-000000000002'
      and action_type='technical_event_resolved'
  ),
  'technical event resolution is audited'
);

select * from finish();
rollback;
