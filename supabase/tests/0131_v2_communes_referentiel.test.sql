begin;
select plan(17);

insert into auth.users(id,email) values ('a1111111-1111-4111-8111-111111110131','com_a@example.com');
insert into public.profiles(user_id,display_name,social_handle) values ('a1111111-1111-4111-8111-111111110131','Com A','com_a_131');

select ok((select count(*) from public.communes) > 34000, 'the referential holds all French communes');
select is((select name from public.communes where id = '54395'), 'Nancy', 'Nancy has its INSEE code 54395');
select is((select name from public.communes where id = '54329'), 'Lunéville', 'Lunéville has its INSEE code 54329');
select is((select name from public.communes where id = '2A004'), 'Ajaccio', 'Corsican codes (2A/2B) are accepted');
select is((select count(*) from public.communes where lat is null or lon is null), 0::bigint, 'every commune has coordinates');
select ok(private.commune_distance_km('54329','54395') between 22 and 28, 'Lunéville-Nancy is about 25 km as the crow flies');
select ok(private.commune_distance_km('75056','13055') between 650 and 680, 'Paris-Marseille is about 660 km');
select throws_ok($q$insert into public.communes(id,name,department,lat,lon,search_name) values ('nancy','x','54',48,6,'x')$q$,'23514',null,'a non-INSEE identifier is refused');
select is((select count(*) from public.outings where commune_id !~ '^[0-9A-B]{5}$'), 0::bigint, 'existing outings point to INSEE codes');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1111111-1111-4111-8111-111111110131","role":"authenticated"}',true);
select is((select public.search_communes('luneville')->0->>'id'), '54329', 'search ignores accents');
select is((select public.search_communes('epinal')->0->>'name'), 'Épinal', 'search finds an accented name');
select ok((select public.search_communes('saint die')->0->>'name') like 'Saint-Dié%', 'search ignores hyphens');
select is(jsonb_array_length(public.search_communes('n')), 0, 'one character returns nothing');
select ok(jsonb_array_length(public.search_communes('sa', 1000)) <= 25, 'the limit is capped at 25');
select is((select public.search_communes('nan')->0->>'name'), 'Nantes', 'the most populated prefix match comes first');
select is(jsonb_array_length(public.search_communes('100%_')), 0, 'LIKE wildcards are escaped');

reset role;
set local role anon;
select throws_ok($q$select public.search_communes('nancy')$q$,'42501',null,'anonymous callers cannot search');

select * from finish();
rollback;
