begin;
select plan(5);

select has_function(
  'public','get_trend_evidence_details',
  array['uuid'],
  'trend evidence detail RPC exists'
);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select * from public.evaluate_trends()$$,
  'owner can evaluate trends before reading evidence'
);

select lives_ok(
  $$select * from public.get_trend_evidence_details(
    (select id from public.trends
     where user_id=auth.uid()
     order by generated_at desc limit 1)
  )$$,
  'owner can read detailed evidence projection'
);

select ok(
  exists(
    select 1
    from public.get_trend_evidence_details(
      (select id from public.trends
       where user_id=auth.uid()
       order by generated_at desc limit 1)
    )
  ),
  'detailed evidence projection returns rows'
);

set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';

select throws_ok(
  $$select * from public.get_trend_evidence_details(
    (select id from public.trends
     where user_id='00000000-0000-4000-8000-000000000001'
     order by generated_at desc limit 1)
  )$$,
  'P0002',
  'trend_not_found',
  'another user cannot read the evidence projection'
);

select * from finish();
rollback;
