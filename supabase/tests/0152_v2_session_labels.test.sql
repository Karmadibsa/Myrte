begin;
select plan(24);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110151','label_a@example.com'),
 ('b1111111-1111-4111-8111-111111110151','label_b@example.com');
insert into public.profiles(user_id,display_name,social_handle,created_at) values
 ('a1111111-1111-4111-8111-111111110151','Axel','label_a_151',now()-interval '30 days'),
 ('b1111111-1111-4111-8111-111111110151','Prisca','label_b_151',now()-interval '30 days');
insert into public.user_custom_tags(id,user_id,label) values
 ('a2222222-2222-4222-8222-222222220151','a1111111-1111-4111-8111-111111110151','Avant le travail'),
 ('b2222222-2222-4222-8222-222222220151','b1111111-1111-4111-8111-111111110151','Genou');
insert into public.sessions(id,user_id,activity_type_id,origin,planning_precision,planned_date,current_planning_state,
  result_status,result_recorded_at)
select ('a3333333-3333-4333-8333-33333333015'||n)::uuid,'a1111111-1111-4111-8111-111111110151',a.id,'planned','date',
  current_date+case when n=3 then 2 else -n end,'scheduled',(array[null,'completed_as_planned','completed_adapted'])[n]::public.session_result_status,
  case when n>1 then now()+interval '1 hour' end
from generate_series(1,3) n, public.activity_types a where a.canonical_key='trail_running';

create function public.zz_act(p_key text) returns uuid language sql stable as
  $$select id from public.activity_types where canonical_key=p_key$$;
create function public.zz_future() returns text language sql stable security definer as
  $$select string_agg(distinct array_to_string(d.label_keys,'+')||':'||coalesce(d.elevation_gain_meters::text,'-'),' ')
    from public.sessions s join public.session_details d on d.session_id=s.id
    where s.user_id=auth.uid() and s.planned_date>current_date$$;
create function public.zz_events() returns text language sql stable security definer as
  $$select string_agg(change_type||':'||array_to_string(changed_fields,'+'),' ' order by id)
    from public.routine_events where user_id=auth.uid()$$;

select ok(not has_function_privilege('anon','public.set_session_details(uuid,text[],uuid[],integer,integer)','execute'),'anon cannot label a session');
select ok(not has_table_privilege('authenticated','public.session_details','select'),'details are only read through functions');
select ok(not has_table_privilege('authenticated','public.routine_slot_details','insert'),'slot details are only written through functions');
select is((select count(*) from public.activity_types where canonical_key='trail_running' and is_system and supports_distance),1::bigint,'trail is a system sport');

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110151';

select is(public.get_session_details('a3333333-3333-4333-8333-333333330151')->>'label_group','trail_running','labels follow the sport');
select is(public.set_session_details('a3333333-3333-4333-8333-333333330151',array['hills','long'],array['a2222222-2222-4222-8222-222222220151']::uuid[],450,430)-'session_id',
  '{"label_group":"trail_running","label_keys":["hills","long"],"custom_tag_ids":["a2222222-2222-4222-8222-222222220151"],"elevation_gain_meters":450,"elevation_loss_meters":430}'::jsonb,'labels, tags and elevation are kept');
select throws_ok($q$select public.set_session_details('a3333333-3333-4333-8333-333333330151',array['intervals'])$q$,'22023','label_not_available','a label of another sport is refused');
select throws_ok($q$select public.set_session_details('a3333333-3333-4333-8333-333333330151','{}',array['b2222222-2222-4222-8222-222222220151']::uuid[])$q$,'P0002','custom_tag_not_found','the tag of someone else is refused');
select throws_ok($q$select public.set_session_details('a3333333-3333-4333-8333-333333330151','{}','{}',-5)$q$,'23514',null,'a negative elevation is refused');

select lives_ok($q$select public.delete_custom_tag('a2222222-2222-4222-8222-222222220151')$q$,'a used tag can be deleted');
select is(public.get_session_details('a3333333-3333-4333-8333-333333330151')->'custom_tag_ids','[]'::jsonb,'it leaves the sessions that had it');

-- Dénivelé : la séance non notée et le prévu d'une séance adaptée ne comptent pas.
select public.set_session_details('a3333333-3333-4333-8333-333333330152','{}','{}',300,280);
select public.set_session_details('a3333333-3333-4333-8333-333333330153','{}','{}',900,900);
select is(public.get_my_bilan_elevation(),'[{"activity_label":"Trail","gain_meters":300,"loss_meters":280,"adapted_gain_meters":0}]'::jsonb,'only elevation really done is counted');
reset role;
update public.sessions set planned_date=current_date-1 where id='a3333333-3333-4333-8333-333333330153';
set local role authenticated;
select is((public.get_my_bilan_elevation()->0->>'adapted_gain_meters')::int,900,'an elevation typed on the day, just before the answer, is counted');
select ok(public.export_my_data()::jsonb->'data' is not null or public.export_my_data()::jsonb::text like '%session_details%','export still answers');
select ok(public.export_my_data()::text like '%routine_slot_details%','export contains the slot details');

-- Semaine-Type.
select public.save_my_routine_slot('a4444444-4444-4444-8444-444444440151',public.zz_act('running'),3::smallint);
select lives_ok($q$select public.set_my_routine_slot_details('a4444444-4444-4444-8444-444444440151',array['easy'],'{}',120)$q$,'a slot can be labelled');
select is(public.zz_future(),'easy:120','the coming sessions receive the labels');
select is(public.zz_events(),'added:','a first label is not a change of routine');
select public.set_my_routine_slot_details('a4444444-4444-4444-8444-444444440151',array['long'],'{}',120);
select is(public.zz_events(),'added: updated:activity','another type of session is a change of routine');
select is(public.zz_future(),'long:120','untouched sessions follow the slot');
select public.save_my_routine_slot('a4444444-4444-4444-8444-444444440151',public.zz_act('strength'),4::smallint);
select is(public.zz_future(),':120','a label of the former sport is dropped');
select is(public.get_my_routine_details()->0->>'elevation_gain_meters','120','slot details are read back');

set local request.jwt.claim.sub = 'b1111111-1111-4111-8111-111111110151';
select throws_ok($q$select public.get_session_details('a3333333-3333-4333-8333-333333330151')$q$,'P0002','session_not_found','the session of someone else stays closed');
select throws_ok($q$select public.set_my_routine_slot_details('a4444444-4444-4444-8444-444444440151')$q$,'P0002','slot_not_found','the slot of someone else stays closed');

select * from finish();
rollback;
