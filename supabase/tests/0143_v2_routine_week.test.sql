begin;
select plan(40);

-- A : inscrit depuis un mois. B : inscrit cette semaine. C : sert aux refus.
insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110143','routine_a@example.com'),
 ('b1111111-1111-4111-8111-111111110143','routine_b@example.com'),
 ('c1111111-1111-4111-8111-111111110143','routine_c@example.com');
insert into public.profiles(user_id,display_name,social_handle,created_at) values
 ('a1111111-1111-4111-8111-111111110143','Axel','routine_a_143',now()-interval '30 days'),
 ('b1111111-1111-4111-8111-111111110143','Prisca','routine_b_143',now()),
 ('c1111111-1111-4111-8111-111111110143','Marie','routine_c_143',now()-interval '30 days');

create function public.zz_run() returns uuid language sql stable as
  $$select id from public.activity_types where canonical_key='running'$$;
create function public.zz_monday(p_plus integer) returns date language sql stable as
  $$select date_trunc('week',private.user_today('a1111111-1111-4111-8111-111111110143'))::date+7*p_plus$$;
create function public.zz_planned(p_week integer) returns bigint language sql stable security definer as
  $$select count(*) from public.sessions s where s.user_id=auth.uid()
    and private.session_week_start(s.origin,s.planned_date,s.planned_week_start)=public.zz_monday(p_week)$$;
create function public.zz_events() returns text language sql stable security definer as
  $$select string_agg(change_type||':'||array_to_string(changed_fields,'+')||':'||is_initial,' ' order by id)
    from public.routine_events where user_id=auth.uid()$$;
grant execute on function public.zz_monday(integer) to authenticated;
grant usage on schema private to authenticated;
grant execute on function private.user_today(uuid) to authenticated;

select ok(not has_function_privilege('anon','public.get_my_routine()','execute'),'anon cannot read a routine');
select ok(not has_function_privilege('anon','public.delete_my_routine_slot(uuid)','execute'),'anon cannot delete a slot');
select ok(not has_function_privilege('anon','public.get_my_week_contract(date)','execute'),'anon cannot read a contract');
select ok(not has_table_privilege('authenticated','public.routine_slots','select'),'slots are only read through functions');
select ok(not has_table_privilege('authenticated','public.routine_events','select'),'events are only read through functions');
select ok(not has_function_privilege('authenticated','private.materialize_routine(uuid)','execute'),'nobody can fill the week of someone else');

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110143';

select is(public.get_my_routine()->'slots','[]'::jsonb,'a routine starts empty');
select is((public.get_my_routine()->>'starts_on')::date,public.zz_monday(1),'an old account starts next monday');

-- Un créneau à jour fixe avec un repère et un Plan B, un créneau flottant, une heure fixe.
select is(public.save_my_routine_slot('10000000-0000-4000-8000-000000000143',public.zz_run(),3::smallint,'after_work',null,45,7000,'group','  Mardi matin  ')->>'plan_b_description','Mardi matin','a slot keeps its trimmed backup plan');
select lives_ok($q$select public.save_my_routine_slot('20000000-0000-4000-8000-000000000143',public.zz_run())$q$,'a floating slot needs no day');
select lives_ok($q$select public.save_my_routine_slot('30000000-0000-4000-8000-000000000143',public.zz_run(),6::smallint,null,'19:00')$q$,'a slot can have a fixed time');
select is(public.zz_planned(0),0::bigint,'the week already started is untouched');
select is(public.zz_planned(1),3::bigint,'next week is ready before monday');
select is(public.zz_planned(2),3::bigint,'and so is the week after');
select is(
  (select concat_ws('/',planned_moment,planned_duration_minutes,planned_distance_meters,company,plan_b_description)
     from public.sessions where planned_date=public.zz_monday(1)+2),
  'after_work/45/7000/group/Mardi matin','the session carries every setting of its slot');
select is((select count(*) from public.sessions where planning_precision='week' and current_planning_state='to_place'),2::bigint,'a floating slot gives a session to place');
select is((select count(*) from public.session_planning_events where event_type='created'),6::bigint,'each session has its creation event');
reset role;
select is((select count(*) from private.notification_jobs where user_id='a1111111-1111-4111-8111-111111110143' and category='session_reminder'),2::bigint,'only fixed times get a reminder');
set local role authenticated;

select throws_ok($q$select public.save_my_routine_slot(gen_random_uuid(),public.zz_run(),null,'morning')$q$,'23514',null,'a floating slot has no moment');
select throws_ok($q$select public.save_my_routine_slot(gen_random_uuid(),public.zz_run(),1::smallint,'morning','08:00')$q$,'23514',null,'a moment or a time, never both');
select throws_ok($q$select public.save_my_routine_slot(gen_random_uuid(),public.zz_run(),1::smallint,'later')$q$,'23514',null,'an unknown moment is refused');
select throws_ok($q$select public.save_my_routine_slot(gen_random_uuid(),gen_random_uuid())$q$,'23503',null,'an unknown activity is refused');

-- Une séance touchée ou supprimée par la personne reste comme elle l'a laissée.
select public.set_session_plan_b((select id from public.sessions where planned_date=public.zz_monday(2)+2),'Autre idée');
reset role;
-- now() est figé dans la transaction de test : on date la modification à la main.
update private.routine_slot_weeks set session_updated_at=now()-interval '1 minute'
 where slot_id='10000000-0000-4000-8000-000000000143' and week_start=public.zz_monday(2);
set local role authenticated;
select public.save_my_routine_slot('10000000-0000-4000-8000-000000000143',public.zz_run(),4::smallint,'after_work',null,45,7000,'group','Mardi matin');
select is((select count(*) from public.sessions where planned_date=public.zz_monday(1)+3),1::bigint,'moving a slot moves its untouched session');
select is((select count(*) from public.sessions where planned_date=public.zz_monday(1)+2),0::bigint,'without leaving the old one');
select is((select plan_b_description from public.sessions where planned_date=public.zz_monday(2)+2),'Autre idée','a session changed by hand stays');
select is(public.zz_planned(2),3::bigint,'and is not doubled');

select public.delete_planned_session(id,updated_at) from public.sessions where planned_date=public.zz_monday(1)+5;
select public.get_my_week_contract(public.zz_monday(1));
select is(public.zz_planned(1),2::bigint,'a session removed by the person never comes back');
select is(public.zz_events(),'added::true added::true added::true updated:timing:true','changes are dated, without any value');

-- Semaine en pause ou allégée.
select public.set_my_week_pause(public.zz_monday(1),false,1);
select is(public.get_my_week_contract(public.zz_monday(1))-'week_start','{"locked":false,"planned_count":2,"paused":false,"target_count":1,"has_routine":true}'::jsonb,'a lighter week is readable');
select public.delete_my_routine_slot('20000000-0000-4000-8000-000000000143');
select is((select initial_count from public.weekly_contracts where week_start=public.zz_monday(1)),1::smallint,'the initial contract follows the routine until monday');
select is(jsonb_array_length(public.get_my_routine()->'slots'),2,'a slot can be removed');

-- Séance unique préparée.
select is((select concat(s.planned_moment,'/',s.plan_b_description) from public.create_prepared_session(public.zz_run(),'date',public.zz_monday(3),p_planned_moment=>'midday',p_plan_b_description=>'Marche') s),'midday/Marche','a single session can be prepared ahead');
select is((select concat(s.planned_time,'/',s.planned_moment,'/',s.plan_b_description) from public.update_prepared_session((select id from public.sessions where planned_date=public.zz_monday(3)),(select updated_at from public.sessions where planned_date=public.zz_monday(3)),public.zz_run(),'datetime',public.zz_monday(3),'18:00',p_planned_moment=>'midday') s),'18:00:00//','a precise time replaces the moment');
select is(jsonb_array_length(public.export_my_data()->'routine_slots'),2,'the export holds the slots');
select is(public.export_my_data()->>'export_version','myrte-user-export-v5','and keeps everything it had');

-- Les autres comptes.
set local request.jwt.claim.sub = 'c1111111-1111-4111-8111-111111110143';
select is(public.get_my_routine()->'slots','[]'::jsonb,'nobody sees the routine of someone else');
select throws_ok($q$select public.delete_my_routine_slot('10000000-0000-4000-8000-000000000143')$q$,'P0002',null,'nor removes it');
select throws_ok($q$select public.save_my_routine_slot('10000000-0000-4000-8000-000000000143',public.zz_run())$q$,'P0002',null,'nor changes it');

-- Semaine d'inscription : elle se remplit, sans figer le contrat.
set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110143';
select public.save_my_routine_slot('40000000-0000-4000-8000-000000000143',public.zz_run(),7::smallint);
select public.save_my_routine_slot('40000000-0000-4000-8000-000000000143',public.zz_run(),7::smallint,'evening');
select is(public.zz_planned(0),1::bigint,'the signup week gets its remaining days');
select is((select count(*) from public.weekly_contracts),0::bigint,'and preparing it freezes no contract');

select * from finish();
rollback;
