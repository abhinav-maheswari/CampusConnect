-- Install once in Supabase SQL Editor for database-wide atomic registration.
-- It uses the existing users, events, and registrations tables only.
create or replace function public.register_for_event(p_user_id uuid, p_event_id uuid)
returns public.registrations
language plpgsql
security invoker
set search_path = public
as $$
declare
  target_event public.events%rowtype;
  registration_count integer;
  created_registration public.registrations%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_event_id::text, 0));

  select * into target_event
  from public.events
  where id = p_event_id
  for update;

  if not found then
    raise exception 'Event not found' using errcode = 'P0002';
  end if;

  if lower(coalesce(target_event.status, '')) = 'closed' then
    raise exception 'This event is closed' using errcode = 'P0001';
  end if;

  select count(*) into registration_count
  from public.registrations
  where event_id = p_event_id;

  if registration_count >= target_event.capacity then
    raise exception 'This event is full' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.registrations
    where user_id = p_user_id and event_id = p_event_id
  ) then
    raise exception 'User is already registered for this event' using errcode = '23505';
  end if;

  insert into public.registrations (user_id, event_id)
  values (p_user_id, p_event_id)
  returning * into created_registration;

  return created_registration;
end;
$$;
