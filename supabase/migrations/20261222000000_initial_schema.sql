-- RailSetu: initial database schema
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.
--
-- Two kinds of tables:
--   • Timetable (stations, trains, train_stops): the same for everyone, anyone can read it.
--   • Personal (profiles, passengers, bookings, booking_passengers, refunds): each user can
--     only see and change their own rows. Row Level Security (RLS) enforces this inside the
--     database itself, so even a buggy page can't show one person's bookings to another.

-- ============================================================================
-- Timetable
-- ============================================================================

create table public.stations (
  code  text primary key,                 -- 'NDLS'
  name  text not null,                    -- 'New Delhi'
  city  text not null,
  state text not null
);

create table public.trains (
  number  text primary key,               -- '12951' (text, so numbers like '02951' keep their 0)
  name    text not null,
  type    text not null check (type in ('Rajdhani', 'Shatabdi', 'Vande Bharat', 'Superfast', 'Express')),
  classes text[] not null,                -- {'1A','2A','3A'}
  runs_on smallint[] not null             -- {0,1,...,6}, 0 = Sunday (same as the app)
);

-- One row per stop, in order. Same shape as the app's [code, arrival, departure, day, km].
create table public.train_stops (
  train_number text not null references public.trains (number) on delete cascade,
  seq          smallint not null,         -- 1 = first stop
  station_code text not null references public.stations (code),
  arrival      time,                      -- null at the first stop
  departure    time,                      -- null at the last stop
  day          smallint not null check (day >= 1),
  km           integer not null check (km >= 0),
  primary key (train_number, seq)
);

create index train_stops_station_idx on public.train_stops (station_code);

-- ============================================================================
-- People and bookings
-- ============================================================================

-- One profile per login. auth.users is Supabase's own table of accounts.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text,
  phone      text,
  created_at timestamptz not null default now()
);

-- The "master list" of saved passengers, so people don't retype family details every time.
create table public.passengers (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (length(trim(name)) > 0),
  age        smallint not null check (age between 0 and 125),
  gender     text not null check (gender in ('M', 'F', 'T')),
  berth_pref text check (berth_pref in ('LB', 'MB', 'UB', 'SL', 'SU')),  -- lower/middle/upper/side lower/side upper
  created_at timestamptz not null default now()
);

create index passengers_user_idx on public.passengers (user_id);

-- "from" and "to" are SQL keywords, so the columns are from_station / to_station.
create table public.bookings (
  pnr          text primary key,          -- 10 digits, like a real PNR
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  train_number text not null references public.trains (number),
  from_station text not null references public.stations (code),
  to_station   text not null references public.stations (code),
  journey_date date not null,
  class        text not null check (class in ('1A', '2A', '3A', 'SL', 'EC', 'CC', '2S')),
  quota        text not null default 'GN' check (quota in ('GN', 'TQ', 'LD', 'SS')),
  status       text not null default 'CONFIRMED' check (status in ('CONFIRMED', 'RAC', 'WAITLIST', 'CANCELLED')),
  total_fare   integer not null check (total_fare >= 0),   -- whole rupees
  created_at   timestamptz not null default now(),
  check (from_station <> to_station)
);

create index bookings_user_idx on public.bookings (user_id, journey_date);

create table public.booking_passengers (
  id     uuid primary key default gen_random_uuid(),
  pnr    text not null references public.bookings (pnr) on delete cascade,
  name   text not null,
  age    smallint not null check (age between 0 and 125),
  gender text not null check (gender in ('M', 'F', 'T')),
  coach  text,                            -- 'B2' (null while waitlisted)
  seat   smallint,
  berth  text,
  status text not null                    -- 'CNF', 'RAC 4', 'WL 12', 'CAN'
);

create index booking_passengers_pnr_idx on public.booking_passengers (pnr);

create table public.refunds (
  id         uuid primary key default gen_random_uuid(),
  pnr        text not null references public.bookings (pnr) on delete cascade,
  amount     integer not null check (amount >= 0),
  status     text not null default 'REQUESTED' check (status in ('REQUESTED', 'PROCESSING', 'CREDITED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- New account → new profile row (automatically, inside the database)
-- ============================================================================

create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, new.raw_user_meta_data ->> 'name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- Row Level Security
-- With RLS on and no policy, a table allows nothing. Each policy below opens one door.
-- (select auth.uid()) is the id of whoever is logged in (null when logged out).
-- ============================================================================

alter table public.stations           enable row level security;
alter table public.trains             enable row level security;
alter table public.train_stops        enable row level security;
alter table public.profiles           enable row level security;
alter table public.passengers         enable row level security;
alter table public.bookings           enable row level security;
alter table public.booking_passengers enable row level security;
alter table public.refunds            enable row level security;

-- Timetable: anyone (even logged out) can read. Nobody can change it through the app.
create policy "Anyone can read stations"    on public.stations    for select to anon, authenticated using (true);
create policy "Anyone can read trains"      on public.trains      for select to anon, authenticated using (true);
create policy "Anyone can read train stops" on public.train_stops for select to anon, authenticated using (true);

-- Profiles: read and edit only your own.
create policy "Read own profile"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Saved passengers: full control over your own list.
create policy "Read own passengers"   on public.passengers for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own passengers"    on public.passengers for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Edit own passengers"   on public.passengers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own passengers" on public.passengers for delete to authenticated using (user_id = (select auth.uid()));

-- Bookings: read, create and update (to cancel) your own. No deleting: history stays.
create policy "Read own bookings"   on public.bookings for select to authenticated using (user_id = (select auth.uid()));
create policy "Create own bookings" on public.bookings for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Update own bookings" on public.bookings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Passengers on a booking and refunds: allowed when the booking they belong to is yours.
create policy "Read own booking passengers" on public.booking_passengers for select to authenticated
  using (exists (select 1 from public.bookings b where b.pnr = booking_passengers.pnr and b.user_id = (select auth.uid())));
create policy "Add own booking passengers" on public.booking_passengers for insert to authenticated
  with check (exists (select 1 from public.bookings b where b.pnr = booking_passengers.pnr and b.user_id = (select auth.uid())));
create policy "Update own booking passengers" on public.booking_passengers for update to authenticated
  using (exists (select 1 from public.bookings b where b.pnr = booking_passengers.pnr and b.user_id = (select auth.uid())));

create policy "Read own refunds" on public.refunds for select to authenticated
  using (exists (select 1 from public.bookings b where b.pnr = refunds.pnr and b.user_id = (select auth.uid())));
create policy "Request own refunds" on public.refunds for insert to authenticated
  with check (exists (select 1 from public.bookings b where b.pnr = refunds.pnr and b.user_id = (select auth.uid())));

-- ============================================================================
-- Table permissions for the app's two roles (anon = logged out, authenticated = logged in).
-- RLS above still decides *which rows*; these decide *which actions* are possible at all.
-- ============================================================================

grant select on public.stations, public.trains, public.train_stops to anon, authenticated;
grant select, update                 on public.profiles           to authenticated;
grant select, insert, update, delete on public.passengers         to authenticated;
grant select, insert, update         on public.bookings           to authenticated;
grant select, insert, update         on public.booking_passengers to authenticated;
grant select, insert                 on public.refunds            to authenticated;
