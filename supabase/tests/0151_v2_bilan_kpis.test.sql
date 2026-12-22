begin;
select plan(12);

insert into auth.users(id,email) values
 ('a1111111-1111-4111-8111-111111110150','kpi_a@example.com'),
 ('b1111111-1111-4111-8111-111111110150','kpi_b@example.com');
insert into public.profiles(user_id,display_name,social_handle,created_at) values
 ('a1111111-1111-4111-8111-111111110150','Axel','kpi_a_150',now()-interval '90 days'),
 ('b1111111-1111-4111-8111-111111110150','Prisca','kpi_b_150',now()-interval '90 days');

create function public.zz_day(p_plus integer) returns date language sql stable as
  $$select date_trunc('week',(now() at time zone 'Europe/Paris'))::date+p_plus$$;
create function public.zz_add(p_day integer, p_status text, p_minutes integer default null, p_company text default null, p_saved boolean default false)
returns void language sql as $$
  insert into public.sessions(user_id,activity_type_id,origin,planning_precision,planned_date,current_planning_state,
    result_status,actual_duration_minutes,actual_distance_meters,result_recorded_at,company,counterfactual_saved)
  select 'a1111111-1111-4111-8111-111111110150',a.id,'planned','date',public.zz_day(p_day),'scheduled',
    p_status::public.session_result_status,p_minutes,p_minutes*100,case when p_status is not null then now() end,
    p_company::public.session_company,p_saved
  from public.activity_types a where a.canonical_key='running';
$$;
create function public.zz_week(p_plus integer) returns jsonb language sql stable as
  $$select w from jsonb_array_elements(public.get_my_bilan_kpis()->'weeks') w where (w->>'week_start')::date=public.zz_day(p_plus)$$;

-- Semaine passée : 4 prévues, dont une adaptée, un repos choisi et une jamais notée.
select public.zz_add(-7,'completed_as_planned',30,'solo');
select public.zz_add(-6,'completed_adapted',20,'solo',true);
select public.zz_add(-5,'rest_decision',null,'solo');
select public.zz_add(-4,null,null,'solo');
-- Il y a cinq semaines : période précédente.
select public.zz_add(-35,'completed_as_planned',60,'duo');
-- Semaine en cours : dimanche prochain n'est pas arrivé à échéance (sauf le dimanche même, déjà noté).
select public.zz_add(0,'completed_as_planned',40);
select public.zz_add(13,null);
insert into public.encouragements(sender_user_id,recipient_user_id,quick_reaction_key)
select 'b1111111-1111-4111-8111-111111110150','a1111111-1111-4111-8111-111111110150',key from public.social_reaction_catalog limit 1;

select ok(not has_function_privilege('anon','public.get_my_bilan_kpis()','execute'),'anon has no summary');
grant execute on function public.zz_day(integer),public.zz_week(integer) to authenticated;
delete from public.weekly_contracts where user_id='a1111111-1111-4111-8111-111111110150' and week_start=public.zz_day(-7);
set local role authenticated;
set local request.jwt.claim.sub = 'a1111111-1111-4111-8111-111111110150';

select is(jsonb_array_length(public.get_my_bilan_kpis()->'weeks'),8,'four weeks and the four before');
select is(public.zz_week(-7)-'week_start','{"target":3,"contract":3,"done":2,"paused":false}'::jsonb,'a chosen rest leaves the denominator');
select is(public.zz_week(0)->>'contract','1','the current week only counts what is due');
select is(public.zz_week(-14)->>'contract','0','an empty week has no contract');
select is(public.get_my_bilan_kpis()->'adapted','{"sessions":1,"minutes":20,"meters":2000,"kept":1}'::jsonb,'adapted volume over four weeks');
select is(public.get_my_bilan_kpis()->'volumes'->0->>'minutes','90','total volume leaves the previous period out');
select is(public.get_my_bilan_kpis()->'company','[{"company":"solo","due":3,"done":2}]'::jsonb,'kept sessions by company');
select is(public.get_my_bilan_kpis()->'encouragements','{"sent":0,"received":1}'::jsonb,'encouragements are counted');
select is((select count(*) from public.weekly_contracts where week_start=public.zz_day(-7)),0::bigint,'reading freezes no contract');
select throws_ok($q$select public.set_my_week_pause(public.zz_day(-7),true)$q$,'23514',null,'a past week cannot be paused afterwards');
select public.set_my_week_pause(public.zz_day(0),true);
select is(public.zz_week(0)-'week_start','{"target":0,"contract":0,"done":0,"paused":true}'::jsonb,'a paused week is left out');

select * from finish();
rollback;
