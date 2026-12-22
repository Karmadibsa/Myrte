begin;
select plan(9);

-- Personnes 1 à 3 : suivies. 4 : retirée. 5 : sans consentement vérifié.
do $$
declare
  v_res uuid := '22222222-2222-4222-8222-222222220150';
begin
  insert into auth.users(id, email) values (v_res, 'res_0150@example.com');
  insert into public.profiles(user_id, display_name, social_handle)
  values (v_res, 'Res 0150', 'res_0150') on conflict (user_id) do nothing;
  insert into private.admin_roles(user_id, role, active, revoked_at)
  values (v_res, 'researcher_admin', true, null) on conflict do nothing;

  insert into auth.users(id, email)
  select ('11111111-1111-4111-8111-00000015000' || n)::uuid, 'l' || n || '_0150@example.com'
  from generate_series(1, 5) n;
  insert into private.study_participants(participant_code, user_id, study_version,
    app_version_at_entry, enrolled_at, consent_verified_at, withdrawn_at)
  select 'T150' || n, ('11111111-1111-4111-8111-00000015000' || n)::uuid, 't', 't', now(),
    case when n <> 5 then now() end, case when n = 4 then now() end
  from generate_series(1, 5) n;

  insert into public.user_custom_tags(user_id, label)
  select ('11111111-1111-4111-8111-00000015000' || n)::uuid, l
  from (values (1, 'Côtes 0150'), (2, ' côtes  0150'), (3, 'CÔTES 0150'),
               (1, 'Chez Paul 0150'), (2, 'Chez Paul 0150'), (4, 'Chez Paul 0150'),
               (5, 'Chez Paul 0150')) v(n, l);
  insert into public.activity_types(label, is_system, owner_user_id)
  select 'Aviron 0150', false, ('11111111-1111-4111-8111-00000015000' || n)::uuid
  from generate_series(1, 3) n;
end;
$$;

create function pg_temp.names(p_kind text) returns text language sql as $$
  select (g->'labels')::text from jsonb_array_elements(public.admin_custom_labels()->'groups') g
  where g->>'kind' = p_kind
$$;

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-4111-8111-000000150001';
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-000000150001","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.admin_custom_labels()$$, '42501', 'admin_forbidden', 'a member cannot read custom labels');
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220150';
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220150","role":"authenticated","aal":"aal1"}';
select throws_ok($$select public.admin_custom_labels()$$, '42501', 'admin_forbidden', 'a researcher needs a second factor');
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222220150","role":"authenticated","aal":"aal2"}';

select ok(pg_temp.names('tags') like '%{"label": "côtes 0150", "people": 3}%', 'spellings are grouped and three people make a name visible');
select ok(public.admin_custom_labels()::text not ilike '%chez paul%', 'a name written by two followed people is never returned');
select ok(pg_temp.names('sports') like '%{"label": "aviron 0150", "people": 3}%', 'created sports follow the same rule');
select ok((select (g->>'hidden_labels')::int >= 1 from jsonb_array_elements(public.admin_custom_labels()->'groups') g where g->>'kind' = 'tags'), 'hidden names are counted');
select ok(public.admin_custom_labels()::text !~ 'T150|11111111', 'no participant code or id is returned');
select is((public.admin_custom_labels()->>'min_people')::int, 3, 'the threshold is told to the screen');

reset role;
select ok(exists(select 1 from private.admin_audit_log where action_type = 'research_custom_labels_viewed'), 'reading is logged');
select * from finish();
rollback;
