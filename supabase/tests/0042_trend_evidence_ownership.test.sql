begin;
select plan(5);

select has_function(
  'private','validate_trend_evidence_ownership',
  array[]::text[],
  'trend evidence ownership guard exists'
);

insert into public.trends(
  id,user_id,trend_type,window_start,window_end,title,statement,
  evidence_summary,algorithm_version
) values (
  '11111111-4444-4444-8444-444444444441',
  '00000000-0000-4000-8000-000000000001',
  'recurring_reason',
  current_date-41,
  current_date,
  'Test owner',
  'Test owner',
  '{}'::jsonb,
  'test'
);

select lives_ok(
  $$insert into public.trend_evidence(
    trend_id,session_id,evidence_type
  ) values (
    '11111111-4444-4444-8444-444444444441',
    (select id from public.sessions
     where user_id='00000000-0000-4000-8000-000000000001'
     order by created_at limit 1),
    'ownership_test'
  )$$,
  'same-owner session can support trend evidence'
);

select throws_ok(
  $$insert into public.trend_evidence(
    trend_id,session_id,evidence_type
  ) values (
    '11111111-4444-4444-8444-444444444441',
    (select id from public.sessions
     where user_id='00000000-0000-4000-8000-000000000002'
     order by created_at limit 1),
    'ownership_test'
  )$$,
  '23514',
  'trend_evidence_owner_mismatch',
  'another user session cannot support trend evidence'
);

select lives_ok(
  $$insert into public.trend_evidence(
    trend_id,session_id,planning_event_id,evidence_type
  ) values (
    '11111111-4444-4444-8444-444444444441',
    (select s.id
     from public.sessions s
     where s.user_id='00000000-0000-4000-8000-000000000001'
       and exists(
         select 1 from public.session_planning_events e
         where e.session_id=s.id
       )
     order by s.created_at limit 1),
    (select e.id
     from public.session_planning_events e
     where e.session_id=(
       select s.id
       from public.sessions s
       where s.user_id='00000000-0000-4000-8000-000000000001'
         and exists(
           select 1 from public.session_planning_events e2
           where e2.session_id=s.id
         )
       order by s.created_at limit 1
     )
     order by e.occurred_at limit 1),
    'ownership_event_test'
  )$$,
  'matching session and planning event remain valid'
);

select throws_ok(
  $$insert into public.trend_evidence(
    trend_id,planning_event_id,evidence_type
  ) values (
    '11111111-4444-4444-8444-444444444441',
    (select e.id
     from public.session_planning_events e
     where e.user_id='00000000-0000-4000-8000-000000000002'
     order by e.occurred_at limit 1),
    'ownership_event_test'
  )$$,
  '23514',
  'trend_evidence_owner_mismatch',
  'another user planning event cannot support trend evidence'
);

select * from finish();
rollback;
