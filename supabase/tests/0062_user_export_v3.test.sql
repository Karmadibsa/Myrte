begin;
select plan(6);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select is(
  public.export_my_data()->>'export_version',
  'myrte-user-export-v4',
  'personal export schema uses the latest explicit version'
);

select ok(
  public.export_my_data() ? 'sessions',
  'personal export keeps session data'
);

select ok(
  public.export_my_data() ? 'weekly_reviews',
  'personal export keeps weekly review data'
);

select ok(
  public.export_my_data()::text not like '%client_request_id%',
  'personal export excludes session creation idempotency keys'
);

select ok(
  public.export_my_data()::text not like '%result_request_fingerprint%'
  and public.export_my_data()::text not like '%result_client_request_id%',
  'personal export excludes result idempotency internals'
);

select ok(
  public.export_my_data()::text not like '%last_client_request_id%',
  'personal export excludes weekly review idempotency internals'
);

select * from finish();
rollback;
