-- RailSetu: cancel some or all passengers on a booking, and record the refund.
-- Run in the Supabase dashboard (SQL Editor) after 20261223000001_pnr_status.sql.
--
-- Three changes that must happen together, so they're one function (one transaction):
--   1. the chosen passengers become 'CAN'
--   2. a row goes into `refunds`
--   3. the booking gets its new overall status
-- `security invoker`: it runs as the logged-in user, so Row Level Security still means you
-- can only cancel your own bookings.

create or replace function public.cancel_passengers(
  p_pnr           text,
  p_passenger_ids uuid[],
  p_refund        integer,
  p_new_status    text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_cancelled integer;
begin
  update public.booking_passengers
     set status = 'CAN'
   where pnr = p_pnr
     and id = any (p_passenger_ids)
     and status <> 'CAN';

  -- If any of them was already cancelled (say, the button was clicked twice), stop:
  -- raising an error undoes the update above, so nobody is refunded twice.
  get diagnostics v_cancelled = row_count;
  if v_cancelled = 0 or v_cancelled <> cardinality(p_passenger_ids) then
    raise exception 'These passengers can''t be cancelled (already cancelled?)';
  end if;

  insert into public.refunds (pnr, amount) values (p_pnr, p_refund);

  update public.bookings set status = p_new_status where pnr = p_pnr;
end;
$$;

revoke execute on function public.cancel_passengers(text, uuid[], integer, text) from public, anon;
grant  execute on function public.cancel_passengers(text, uuid[], integer, text) to authenticated;
