begin;
select plan(3);

do $$
begin
  insert into auth.users(id, email) values
    ('11111111-1111-4111-8111-111111110106', 'v2_fb_guard@example.com')
  on conflict (id) do nothing;
  insert into public.profiles(user_id, display_name, social_handle) values
    ('11111111-1111-4111-8111-111111110106', 'Guard FB', 'guard_fb_106')
  on conflict (user_id) do nothing;
end;
$$;

set local role authenticated;
set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111110106';

select throws_ok(
  $$select public.submit_feedback_report('bug','/today','ui','minor','Texte valide', jsonb_build_object('blob', repeat('x', 6000)))$$,
  '22023', 'feedback_metadata_too_large', 'metadata over 4 KB is rejected'
);

select lives_ok(
  $$select public.submit_feedback_report('bug','/today','ui','minor','Texte ' || g, '{}'::jsonb) from generate_series(1,20) g$$,
  '20 reports in one hour are accepted'
);

select throws_ok(
  $$select public.submit_feedback_report('bug','/today','ui','minor','Un de trop', '{}'::jsonb)$$,
  '54000', 'feedback_rate_limited', '21st report in one hour is rate limited'
);

select * from finish();
rollback;
