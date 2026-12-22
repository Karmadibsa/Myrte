begin;
select plan(6);

insert into auth.users(id,email) values ('a1111111-1111-4111-8111-111111110154','kept_a@example.com');
insert into public.profiles(user_id,display_name,social_handle,created_at) values
 ('a1111111-1111-4111-8111-111111110154','Axel','kept_a_154',now()-interval '30 days');

create function public.zz_act(p_key text) returns uuid language sql stable as
  $$select id from public.activity_types where canonical_key=p_key$$;
create function public.zz_next() returns uuid language sql stable security definer as
  $$select id from public.sessions where user_id=auth.uid() and planned_date>current_date order by planned_date limit 1$$;
create function public.zz_labels(p_id uuid) returns text language sql stable security definer as
  $$select array_to_string(label_keys,'+')||':'||coalesce(elevation_gain_meters::text,'-') from public.session_details where session_id=p_id$$;
create function public.zz_doubled() returns bigint language sql stable security definer as
  $$select count(*) from (select 1 from public.sessions where user_id=auth.uid()
    group by date_trunc('week',planned_date) having count(*)>1) d$$;

set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110154';
select public.save_my_routine_slot('a4444444-4444-4444-8444-444444440154',public.zz_act('running'),1::smallint,null,null,40);
select public.set_my_routine_slot_details('a4444444-4444-4444-8444-444444440154',array['easy'],'{}',120);

create temporary table zz_kept as select public.zz_next() as id;
select ok((select id from zz_kept) is not null,'the routine prepares a coming session');
select public.set_session_details((select id from zz_kept),array['long'],'{}',300);

select public.save_my_routine_slot('a4444444-4444-4444-8444-444444440154',public.zz_act('running'),1::smallint,null,null,55);
select is(public.zz_labels((select id from zz_kept)),'long:300','a session detailed by hand survives a change of its slot');
select is((select planned_duration_minutes from public.sessions where id=(select id from zz_kept)),40,'and keeps what was planned');
select is(public.zz_doubled(),0::bigint,'no second session is prepared the same week');
select ok(not exists(select 1 from public.sessions where planned_duration_minutes=40 and id<>(select id from zz_kept) and planned_date>current_date),'the other sessions follow the slot');
select ok((select count(*) from public.sessions where planned_duration_minutes=55)>0,'with the new duration');

select * from finish();
rollback;
