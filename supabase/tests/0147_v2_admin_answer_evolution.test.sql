begin;
select plan(10);

do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220147';
  u uuid[] := array['11111111-1111-4111-8111-000000147001', '11111111-1111-4111-8111-000000147002']::uuid[];
begin
  insert into auth.users(id, email)
  select x, 'e_0147_' || n || '@example.com' from unnest(u || v_res) with ordinality t(x, n);
  insert into public.profiles(user_id, display_name, social_handle)
  select x, 'E 0147', 'e_0147_' || n from unnest(u || v_res) with ordinality t(x, n)
  on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role) values (v_res, 'researcher_admin') on conflict do nothing;
  insert into private.study_participants(participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at, withdrawn_at)
  select 'T147' || n, x, 't', 't', now() - interval '80 days', case when n = 2 then now() end
  from unnest(u) with ordinality t(x, n);
  insert into private.study_questionnaire_responses(study_participant_id, milestone, kind,
    study_day, answers, targets, app_version)
  select sp.id, q.milestone, q.kind, q.day, q.answers::jsonb, '{}', 't'
  from private.study_participants sp cross join (values
    ('J0', 'initial', 0, '{"a1":2,"a4":5,"goal_scores":{"g1":3,"g2":6},"goal_values":{"g1":77}}'),
    ('J28', 'final', 28, '{"a1":4,"c2a":"unused","c3":{"circle":5,"support":"unused","outings":2},"c5":"Texte libre 0147","d1":8,"d3":true}'),
    ('J42', 'followup', 42, '{"a1":3}'),
    ('J56', 'followup', 56, '{"a1":5}')
  ) q(milestone, kind, day, answers)
  where sp.participant_code in ('T1471', 'T1472');
end;
$$;

create function pg_temp.v(p_item text, p_milestone text) returns numeric language sql as $$
  select (a->>'value')::numeric from jsonb_array_elements(public.admin_answer_evolution()->'answers') a
  where a->>'participant_code' = 'T1471' and a->>'item' = p_item and a->>'milestone' = p_milestone
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-000000147001';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-000000147001","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_answer_evolution()$$, '42501', 'admin_forbidden', 'a member cannot read answers');

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220147';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220147","role":"authenticated","aal":"aal2"}';
select is(pg_temp.v('a1', 'J0'), 2.00, 'an answer is read at its milestone');
select is(pg_temp.v('a1', 'J42'), 5.00, 'the last follow-up stands for J42 and later');
select is(pg_temp.v('b_goals', 'J0'), 4.50, 'goal scores are averaged per person');
select is(pg_temp.v('c3', 'J28'), 3.50, 'unused mechanisms are left out of C3');
select is(pg_temp.v('c2a', 'J28'), null, 'an unused answer is not a score');
select ok(public.admin_answer_evolution()::text not like '%Texte libre%', 'free text never leaves');
select ok(public.admin_answer_evolution()::text !~ '77|goal_values', 'goal values never leave');
select ok(public.admin_answer_evolution()::text not like '%T1472%', 'withdrawn people are left out');

reset role;
select ok(exists(select 1 from private.admin_audit_log where action_type = 'research_answer_evolution_viewed'), 'reading is logged');
select * from finish();
rollback;
