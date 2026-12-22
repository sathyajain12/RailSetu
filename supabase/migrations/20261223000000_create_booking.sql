-- RailSetu: save a booking and its passengers together.
-- Run in the Supabase dashboard (SQL Editor) after the initial schema.
--
-- A booking is two inserts: one row in `bookings`, then one row per passenger in
-- `booking_passengers`. Doing both inside one function makes them a single transaction:
-- if the second insert fails, the first is undone too, so there's never a booking with
-- no passengers. (Users can't delete bookings, so a half-saved one would be stuck.)
--
-- `security invoker` means it runs as the logged-in user, so the usual Row Level
-- Security rules still apply: you can only create bookings for yourself.

create or replace function public.create_booking(
  p_pnr          text,
  p_train_number text,
  p_from_station text,
  p_to_station   text,
  p_journey_date date,
  p_class        text,
  p_quota        text,
  p_status       text,
  p_total_fare   integer,
  p_passengers   jsonb    -- [{ "name", "age", "gender", "coach", "seat", "berth", "status" }, ...]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_array_length(p_passengers) not between 1 and 6 then
    raise exception 'A booking needs 1 to 6 passengers';
  end if;

  insert into public.bookings
    (pnr, train_number, from_station, to_station, journey_date, class, quota, status, total_fare)
  values
    (p_pnr, p_train_number, p_from_station, p_to_station, p_journey_date, p_class, p_quota, p_status, p_total_fare);

  insert into public.booking_passengers (pnr, name, age, gender, coach, seat, berth, status)
  select p_pnr,
         p ->> 'name',
         (p ->> 'age')::smallint,
         p ->> 'gender',
         p ->> 'coach',
         (p ->> 'seat')::smallint,
         p ->> 'berth',
         p ->> 'status'
  from jsonb_array_elements(p_passengers) as p;
end;
$$;

-- Only logged-in users may call it (Postgres lets everyone call new functions by default).
revoke execute on function public.create_booking(text, text, text, text, date, text, text, text, integer, jsonb) from public, anon;
grant  execute on function public.create_booking(text, text, text, text, date, text, text, text, integer, jsonb) to authenticated;
