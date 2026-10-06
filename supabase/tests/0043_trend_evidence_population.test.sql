begin;
select plan(4);

set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';

select lives_ok(
  $$select public.create_planned_session(
    (select id from public.activity_types where canonical_key='walking_hiking'),
    'date',
    (
      select max(created_event.new_date)
      from public.sessions s
      join lateral (
        select e.new_date
        from public.session_planning_events e
        where e.session_id=s.id
          and e.event_type='created'
          and e.new_date is not null
        order by e.occurred_at asc
        limit 1
      ) created_event on true
      where s.user_id=auth.uid()
        and s.origin='planned'
        and s.result_status is not null
      group by extract(isodow from created_event.new_date)
      having count(*)>=4
      order by count(*) desc
      limit 1
    ),
    null,
    null,
    30,
    null,
    null,
    '22222222-4444-4444-8444-444444444445'::uuid
  )$$,
  'unresolved session can be added in the same weekday context'
);

select lives_ok(
  $$select * from public.evaluate_trends()$$,
  'trend evaluation succeeds with unresolved comparable session present'
);

select ok(
  exists(
    select 1
    from public.trends t
    where t.user_id=auth.uid()
      and t.trend_type='planning_context'
  ),
  'planning-context trend is still generated from resolved population'
);

select ok(
  not exists(
    select 1
    from public.trend_evidence te
    join public.sessions s on s.id=te.session_id
    join public.trends t on t.id=te.trend_id
    where t.user_id=auth.uid()
      and t.trend_type='planning_context'
      and s.client_request_id='22222222-4444-4444-8444-444444444445'::uuid
  ),
  'unresolved session is not exposed as evidence for the trend'
);

select * from finish();
rollback;
