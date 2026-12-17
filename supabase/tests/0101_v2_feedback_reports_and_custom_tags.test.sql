begin;
select plan(13);

select has_table('public', 'feedback_reports', 'feedback_reports table exists');
select has_table('public', 'user_custom_tags', 'user_custom_tags table exists');

do $$
declare
  v_u1 uuid := '11111111-1111-4111-8111-111111110101';
  v_u2 uuid := '22222222-2222-4222-8222-222222220101';
begin
  insert into auth.users(id, email) values
    (v_u1, 'v2_fb_u1@example.com'),
    (v_u2, 'v2_fb_u2@example.com')
  on conflict (id) do nothing;

  insert into public.profiles(user_id, display_name, social_handle) values
    (v_u1, 'Alice FB', 'alice_fb_101'),
    (v_u2, 'Bob FB', 'bob_fb_101')
  on conflict (user_id) do nothing;
end;
$$;

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110101';

select throws_ok(
  $$select * from public.feedback_reports$$,
  '42501',
  null,
  'authenticated user cannot query feedback_reports directly'
);

select is(
  (public.submit_feedback_report('bug', '/accueil', 'Plan B', 'annoying', 'Bouton peu visible sur mobile', '{"viewport":"390x844"}'::jsonb))->>'kind',
  'bug',
  'authenticated user can submit a valid feedback report'
);

select throws_ok(
  $$select public.submit_feedback_report('other', '/accueil', 'UI', 'minor', 'Texte valide')$$,
  '22023',
  'invalid_feedback_kind',
  'invalid feedback kind is rejected'
);

select throws_ok(
  $$select public.submit_feedback_report('idea', '/accueil', 'UI', 'suggestion', 'ab')$$,
  '22023',
  'invalid_feedback_summary',
  'too short feedback summary is rejected'
);

select is(
  jsonb_array_length(public.get_my_feedback_reports(20)),
  1,
  'owner sees their own feedback report'
);

select is(
  (public.create_custom_tag('Douleur genou', 'amber'))->>'label',
  'Douleur genou',
  'owner can create a custom tag'
);

select throws_ok(
  $$select public.create_custom_tag('  douleur genou  ', 'plum')$$,
  '23505',
  null,
  'duplicate custom tag label (case/trim insensitive) is rejected'
);

select is(
  jsonb_array_length(public.get_my_custom_tags()),
  1,
  'owner sees one custom tag'
);

do $$
begin
  perform set_config('my.u1_tag_id', public.get_my_custom_tags()->0->>'id', true);
end;
$$;

set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222220101';

select is(
  jsonb_array_length(public.get_my_feedback_reports(20)),
  0,
  'other user does not see another user feedback reports'
);

select throws_ok(
  $$select public.delete_custom_tag(current_setting('my.u1_tag_id')::uuid)$$,
  'P0002',
  'custom_tag_not_found',
  'other user cannot delete owner custom tag'
);

reset role;
set local role anon;
set local request.jwt.claim.role = 'anon';
set local request.jwt.claim.sub = '';

select throws_ok(
  $$select public.submit_feedback_report('idea', '/accueil', 'UI', 'suggestion', 'Idée anonyme')$$,
  '42501',
  null,
  'anon role cannot execute submit_feedback_report'
);

select * from finish();
rollback;
