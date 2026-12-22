-- RailSetu: public PNR status, and passengers kept in the order they were entered.
-- Run in the Supabase dashboard (SQL Editor) after 20261223000000_create_booking.sql.

-- ─── 1. Passenger order ──────────────────────────────────────────────────────────────────
-- Passengers were sorted by their id, which is random, so "Passenger 2" could come first.
-- `seq` remembers each passenger's position (1, 2, 3, …) in the booking.

alter table public.booking_passengers add column if not exists seq smallint;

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
  p_passengers   jsonb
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

  -- `with ordinality` numbers the list items 1, 2, 3, … in the order they were sent.
  insert into public.booking_passengers (pnr, seq, name, age, gender, coach, seat, berth, status)
  select p_pnr,
         x.n,
         x.p ->> 'name',
         (x.p ->> 'age')::smallint,
         x.p ->> 'gender',
         x.p ->> 'coach',
         (x.p ->> 'seat')::smallint,
         x.p ->> 'berth',
         x.p ->> 'status'
  from jsonb_array_elements(p_passengers) with ordinality as x(p, n);
end;
$$;

-- ─── 2. PNR status for anyone ────────────────────────────────────────────────────────────
-- Anyone with a PNR can check it (say, a friend meeting you at the station), but bookings
-- are private: Row Level Security only shows people their own. This function is the one
-- safe exception. It runs with the owner's rights (`security definer`) so it can read any
-- booking, and it returns ONLY the travel details: no names, ages or account details.
-- Returns null if there's no booking with that PNR.

create or replace function public.pnr_status(p_pnr text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'pnr',          b.pnr,
    'train_number', b.train_number,
    'from_station', b.from_station,
    'to_station',   b.to_station,
    'journey_date', b.journey_date,
    'class',        b.class,
    'quota',        b.quota,
    'status',       b.status,
    'passengers',   coalesce((
      select jsonb_agg(
               jsonb_build_object('status', bp.status, 'coach', bp.coach, 'seat', bp.seat, 'berth', bp.berth)
               order by bp.seq nulls last, bp.id)
      from public.booking_passengers bp
      where bp.pnr = b.pnr
    ), '[]'::jsonb)
  )
  from public.bookings b
  where b.pnr = p_pnr;
$$;

revoke execute on function public.pnr_status(text) from public;
grant  execute on function public.pnr_status(text) to anon, authenticated;
