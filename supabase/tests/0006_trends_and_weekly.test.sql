begin;
select plan(7);

-- Seed PTEST01 should produce a recurring fatigue reason trend.
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
select ok((select count(*) from public.evaluate_trends()) >= 1,'PTEST01 evaluates at least one trend');
select ok(exists(select 1 from public.trends where user_id=auth.uid() and trend_type='recurring_reason' and numerator>=3),'recurring reason trend has explicit numerator');
select ok(exists(select 1 from public.trend_evidence e join public.trends t on t.id=e.trend_id where t.user_id=auth.uid() and t.trend_type='recurring_reason'),'recurring reason exposes evidence rows');

-- Weekly snapshot is generated server-side.
select lives_ok($$select public.submit_weekly_review(
  (current_date - (extract(isodow from current_date)::int - 1))::date,
  'Semaine de test synthétique',
  'unsure',
  null,
  '06060606-0000-4000-8000-000000000001'::uuid
)$$ ,'weekly review RPC succeeds for Monday week start');
select ok(exists(select 1 from public.weekly_reviews where user_id=auth.uid() and factual_snapshot ? 'planned_count'),'weekly review stores factual snapshot');

-- PTEST02 has four comparable weekday sessions, three changed.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
select ok((select count(*) from public.evaluate_trends()) >= 1,'PTEST02 evaluates planning-context trend');
select ok(exists(select 1 from public.trends where user_id=auth.uid() and trend_type='planning_context' and denominator>=4 and numerator>=3),'planning trend exposes numerator and denominator');

select * from finish();
rollback;
