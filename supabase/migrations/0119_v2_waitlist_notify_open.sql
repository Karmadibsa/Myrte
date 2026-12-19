begin;

-- « Prévenir l'ouverture » : met en file (private.email_outbox, PR #68) un e-mail
-- « c'est ouvert » pour chaque personne de la liste d'attente pas encore prévenue.
-- Garde-fou : refusé tant que la création de compte est fermée. Une seule fois par
-- personne (clé d'idempotence). L'adresse et le jeton de désinscription sont
-- effacés de la file par complete_email_outbox dès l'envoi ; la purge de la liste
-- (0118) supprime ensuite la ligne.

alter table private.email_outbox drop constraint email_outbox_kind_check;
alter table private.email_outbox add constraint email_outbox_kind_check
  check (kind in ('circle_invite', 'study_milestone', 'feedback_admin', 'waitlist_open'));

create or replace function public.admin_notify_waitlist_open()
returns integer
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_count integer;
begin
  if not private.has_active_admin_role('researcher_admin') then
    raise exception 'admin_forbidden' using errcode = '42501';
  end if;
  if not coalesce((select account_signup_open from private.platform_settings), true) then
    raise exception 'signup_closed' using errcode = '55000';
  end if;

  with todo as (
    select id, email, unsubscribe_token
    from private.waitlist_entries
    where notified_at is null
    for update
  ), queued as (
    insert into private.email_outbox(kind, to_email, payload, idempotency_key)
    select 'waitlist_open', t.email,
           jsonb_build_object('token', t.unsubscribe_token::text),
           'waitlist:' || t.id::text
    from todo t
    on conflict (idempotency_key) do nothing
    returning idempotency_key
  ), marked as (
    update private.waitlist_entries w
       set notified_at = now()
      from todo t
     where w.id = t.id
    returning w.id
  )
  select count(*) into v_count from marked;

  insert into private.admin_audit_log(admin_user_id, action_type, target_type, metadata)
  values (auth.uid(), 'waitlist_open_notified', 'waitlist', jsonb_build_object('count', v_count));
  return v_count;
end;
$$;
revoke all on function public.admin_notify_waitlist_open() from public, anon;
grant execute on function public.admin_notify_waitlist_open() to authenticated;

-- Retrait du consentement : quitter la liste annule aussi l'e-mail déjà en file et
-- efface l'adresse et le jeton copiés dans la file d'envoi.
create or replace function public.leave_waitlist(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_id uuid;
begin
  if p_token is null then
    raise exception 'invalid_token' using errcode = '22023';
  end if;
  delete from private.waitlist_entries where unsubscribe_token = p_token returning id into v_id;
  if v_id is not null then
    update private.email_outbox
       set status = 'cancelled', to_email = null, payload = '{}'::jsonb
     where idempotency_key = 'waitlist:' || v_id::text
       and status in ('pending', 'sending');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.leave_waitlist(uuid) from public, anon, authenticated;
grant execute on function public.leave_waitlist(uuid) to service_role;

commit;
