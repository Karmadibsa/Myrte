begin;
select plan(19);

select has_table('public','practice_profiles','practice_profiles exists');
select has_table('public','activity_types','activity_types exists');
select has_table('public','sessions','sessions exists');
select has_table('public','session_planning_events','session_planning_events exists');
select has_table('public','reason_catalog','reason_catalog exists');
select has_table('public','weekly_reviews','weekly_reviews exists');
select has_table('public','trends','trends exists');
select has_table('public','friendships','friendships exists');
select has_table('public','sharing_presets','sharing_presets exists');
select has_table('public','encouragements','encouragements exists');
select has_table('public','notification_preferences','notification_preferences exists');
select has_table('private','study_participants','study_participants is private');
select has_table('private','study_actions','study_actions is private');
select has_table('private','notification_jobs','notification_jobs is private');
select has_table('private','technical_events','technical_events is private');

select is(
  (select count(*)::integer from public.activity_types where is_system),
  12,
  '12 system activities are seeded, Trail included (0152)'
);
select is(
  (select count(*)::integer from public.reason_catalog where active),
  10,
  '10 initial result/planning reasons are seeded'
);
select ok(
  exists(select 1 from pg_indexes where schemaname='public' and indexname='sessions_pending_result_idx'),
  'pending-result partial index exists'
);
select ok(
  exists(select 1 from pg_indexes where schemaname='public' and indexname='friendships_pair_unique'),
  'friendship unordered-pair unique index exists'
);

select * from finish();
rollback;
