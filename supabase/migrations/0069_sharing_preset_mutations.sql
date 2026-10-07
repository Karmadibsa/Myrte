begin;

grant select on public.sharing_presets to authenticated;
revoke insert, update, delete on public.sharing_presets from authenticated;

commit;
