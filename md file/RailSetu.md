# RailSetu — Project Plan

A redesigned Indian railway ticket booking website: the full booking experience of IRCTC, rebuilt to be faster and clearer, plus features the official site doesn't have.

> **Concept redesign — not affiliated with IRCTC or Indian Railways.**
> All bookings, seats, payments and PNRs are simulated. No real tickets are booked.

*"RailSetu" is a working name. Change it whenever you like.*

---

## 1. Goals

- Rebuild the core IRCTC booking flow with a modern, mobile-first, fast interface.
- Fix its biggest pain points: timeouts, captchas, clutter, one-class-at-a-time availability, confusing refunds.
- Add new features that make booking and travelling easier.
- Deploy it with a shareable link, to use as a portfolio project.
- **Learn while building:** code along and understand every part.

### Ground rules
- Use our own name and logo, not IRCTC or Indian Railways branding.
- Show the "concept redesign / not affiliated" note in the footer and on the payment page.
- Payments are mock only. Never collect real card or UPI details.

---

## 2. Tech stack

| Part | Choice | Why |
|---|---|---|
| Framework | **Next.js 16** (App Router, TypeScript) | Pages and backend API in one codebase |
| Styling | **Tailwind CSS v4** (+ shadcn/ui components later) | Fast to build, consistent design |
| Database | **Supabase** (PostgreSQL) | Hosted Postgres with a good dashboard |
| Auth | **Supabase Auth** (email + OTP / magic link) | Login without writing auth ourselves |
| Hosting | **Vercel** | Free, deploys automatically on every GitHub push |
| Code hosting | **GitHub** | Version control, connected to Vercel |
| Runtime | Node.js (installed: v26) | Runs the dev server and builds |

---

## 3. Features

### Phase 1: core booking flow ("the clone, but better")
- [ ] **Home and search:** From/To with station autocomplete (code, city or name), swap button, date picker, class and quota (General, Tatkal, Ladies, Senior Citizen)
- [ ] **Search results:** every train between two stations, with **availability for all classes in one view** and a ±3-day date strip
- [ ] **Filters and sorting:** by departure time, duration, train type and class
- [ ] **Train details:** full route with all stops, timings, distance, fare breakdown
- [ ] **Login / signup:** Supabase Auth with mocked OTP-style flow
- [ ] **Booking:** saved passengers (master list), berth preference, seat/coach map, review page
- [ ] **Mock payment:** fake UPI / card screen that always works (clearly labelled as a demo)
- [ ] **E-ticket:** generated PNR, ticket page, downloadable PDF, QR code
- [ ] **My bookings:** upcoming and past trips, PNR status, cancellation, **refund tracker**

### Phase 2: the "better" features
- [ ] **Waitlist confirmation chance:** a simulated percentage ("78% likely to confirm")
- [ ] **Alternate routes:** "No seats direct? Train A to Junction X, then Train B"
- [ ] **Split journey / nearby boarding:** find seats by boarding from a nearby station
- [ ] **Live train tracking:** simulated running status with delays and platform numbers
- [ ] **Tatkal prep mode:** fill everything in advance, countdown, one-tap submit
- [ ] **Availability alerts:** "Notify me when 3A opens on this date"

### Phase 3: extras
- [ ] Food ordering to your seat
- [ ] Coach position guide (where your coach stops on the platform)
- [ ] Share live trip with family
- [ ] Hindi and other regional languages
- [ ] Dark mode, accessibility polish (screen readers, high contrast, keyboard navigation)
- [ ] Group booking for more than 6 passengers
- [ ] Train reviews (cleanliness, food, punctuality)

---

## 4. Pages (routes)

| Route | Page |
|---|---|
| `/` | Home with search form |
| `/search?from=NDLS&to=MMCT&date=2026-12-28&class=3A&quota=GN` | Search results |
| `/train/[number]` | Train details and route |
| `/book/[number]?from=&to=&date=&class=` | Passenger details and seat selection |
| `/book/review` | Review booking |
| `/book/payment` | Mock payment |
| `/ticket/[pnr]` | E-ticket |
| `/pnr` | PNR status lookup |
| `/bookings` | My bookings (logged in) |
| `/login`, `/signup` | Auth |
| `/track/[number]` | Live train tracking (Phase 2) |

---

## 5. Folder structure

```
railsetu/
├── PROJECT_PLAN.md          ← this file
├── src/
│   ├── app/                 ← pages (each folder = a URL)
│   │   ├── layout.tsx       ← shared header/footer for every page
│   │   ├── page.tsx         ← home page "/"
│   │   ├── search/page.tsx  ← "/search"
│   │   ├── train/[number]/page.tsx
│   │   └── ...
│   ├── components/          ← reusable UI pieces (StationInput, TrainCard, ...)
│   └── lib/
│       ├── data/
│       │   ├── stations.ts  ← ✅ done: 45 real stations + search
│       │   └── trains.ts    ← ✅ done: 26 sample trains with routes
│       ├── dates.ts         ← date helpers (IST-safe)
│       ├── search.ts        ← find trains, availability, fares
│       └── supabase/        ← Supabase client setup
├── supabase/
│   └── migrations/          ← SQL to create tables
└── public/                  ← images, logo
```

---

## 6. Data

### Sample data (already written)
- **Stations:** 45 real station codes (NDLS, MMCT, HWH, MAS, SBC, ...)
- **Trains:** 26 real train numbers (Rajdhani, Shatabdi, Vande Bharat, Superfast), with stops, times, day of journey and distance. Timings are approximate.

Each stop is stored as: `[station code, arrival, departure, day, km from origin]`
Example: `["KOTA", "03:10", "03:15", 2, 919]` means it arrives at Kota at 03:10 on day 2, leaves at 03:15, 919 km from the start.

### Simulated values
- **Availability:** generated from a hash of (train, date, class), so the same search always shows the same result. Dates further away have more seats. Statuses: `AVL 42`, `RAC 12`, `WL 23`, `REGRET`.
- **Fares:** distance × per-km rate for the class, plus reservation charge, plus a premium for Rajdhani / Shatabdi / Vande Bharat. Rounded to ₹5.

| Class | Name | Rate per km (approx.) |
|---|---|---|
| 1A | AC First Class | ₹2.90 |
| 2A | AC 2 Tier | ₹1.75 |
| 3A | AC 3 Tier | ₹1.20 |
| SL | Sleeper | ₹0.45 |
| EC | Executive Chair Car | ₹2.10 |
| CC | AC Chair Car | ₹1.00 |
| 2S | Second Sitting | ₹0.30 |

### Supabase tables (Phase 1)

```
stations     code (PK), name, city, state
trains       number (PK), name, type, classes[], runs_on[]
train_stops  train_number, seq, station_code, arrival, departure, day, km
profiles     id (= auth user id), name, phone
passengers   id, user_id, name, age, gender, berth_pref      ← saved passenger list
bookings     pnr (PK), user_id, train_number, from, to, journey_date,
             class, quota, status, total_fare, created_at
booking_passengers  pnr, name, age, gender, coach, seat, berth, status
refunds      id, pnr, amount, status, created_at, updated_at
```

**Row Level Security** is on for `profiles`, `passengers`, `bookings` and `refunds`: each user can only read and change their own rows.

---

## 7. Setup (on your own computer)

1. Install Node.js (done): `winget install OpenJS.NodeJS.LTS`
2. Install packages inside the project folder: `npm install`
3. Start the dev server: `npm run dev` and open http://localhost:3000
4. Create a Supabase project at supabase.com and copy its URL and anon key into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
   (`.env.local` is in `.gitignore`, so it never goes to GitHub.)
5. Push the code to a GitHub repo.
6. In Vercel, import the GitHub repo and add the same two environment variables.

---

## 8. Build order

1. ✅ Install Node.js
2. ✅ Create the Next.js + Tailwind project
3. ✅ Station and train sample data
4. ⬜ Date helpers + search logic (availability, fares)
5. ⬜ Home page with search form and station autocomplete
6. ⬜ Search results page with all-class availability and date strip
7. ⬜ Train details page
8. ⬜ Set up Supabase: tables, seed data, auth
9. ⬜ Login / signup
10. ⬜ Booking flow → mock payment → e-ticket with PNR
11. ⬜ My bookings, PNR status, cancellation, refunds
12. ⬜ Push to GitHub and deploy on Vercel
13. ⬜ Phase 2 features
14. ⬜ Phase 3 features

---

## 9. Design

- **Colours:** deep navy (trust, rail) + saffron/orange accent (Indian, energetic), white space.
- **Mobile first:** most users book on phones.
- **No pop-up ads, no captchas, no surprise logouts.**
- **One screen, one job:** each step of booking does one thing clearly.
- **Plain language:** "Waitlisted — 78% chance to confirm" instead of "GNWL 23/WL 12".
