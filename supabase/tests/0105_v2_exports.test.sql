begin;
select plan(8);

insert into auth.users(id,email)
values('11111111-1111-4111-8111-111111110105','v2_export_a@example.com');
insert into public.profiles(user_id,display_name,social_handle)
values('11111111-1111-4111-8111-111111110105','Export A','export_a_105');
insert into private.study_participants(
  participant_code,user_id,study_version,app_version_at_entry,enrolled_at,consent_verified_at
) values('P990105','11111111-1111-4111-8111-111111110105','protocol-v2','2.0.0',now(),now());
insert into private.study_questionnaire_responses(
  study_participant_id,milestone,kind,study_day,answers,targets,app_version
)
select id,'J0','initial',0,'{"a1":4}'::jsonb,'{"goals":[]}'::jsonb,'2.0.0'
from private.study_participants where participant_code='P990105';

set local role authenticated;
set local request.jwt.claims='{"sub":"11111111-1111-4111-8111-111111110105","role":"authenticated"}';
select lives_ok($$select public.create_my_goal('sport_cap','Courir 10 km','km',6,10)$$,'a goal exists');
select is(public.export_my_data()->'goals'->0->>'title','Courir 10 km','personal export has goals');
select is(
  public.export_my_data()->'study'->'questionnaires'->0->>'milestone','J0',
  'personal export has the questionnaires'
);
select ok(
  public.export_my_data() ?& array['goal_entries','custom_tags','feedback_reports'],
  'personal export has every V2 collection'
);

set local request.jwt.claims=
  '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
create function pg_temp.exported() returns jsonb language sql as $$
  select p from jsonb_array_elements(public.admin_export_research()->'participants') p
  where p->>'participant_code'='P990105'
$$;
select is(
  pg_temp.exported()->'questionnaires'->0->'answers'->>'a1','4','research export has the answers'
);
select ok(
  public.admin_export_research()::text not like '%user_id%','research export hides account identifiers'
);
select ok(
  public.admin_export_research()::text not like '%plan_b_description%',
  'research export never holds the free text of a Plan B'
);

reset role;
update private.study_participants set withdrawn_at=now()+interval '1 second' where participant_code='P990105';
set local role authenticated;
select is(pg_temp.exported(),null,'a withdrawn participant leaves the research export');

select * from finish();
rollback;
