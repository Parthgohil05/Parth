# Parking Manager

An iOS-style Progressive Web App (PWA) to record parked **cars and bikes** as a permanent,
serial-numbered ledger and to track day-wise revenue. Installs to the home screen on iPhone
and Android. Built to run **free** and stay responsive (no server to spin down).

- **Frontend:** Vite + React + Framework7 (iOS theme) + vite-plugin-pwa
- **Backend/DB:** Supabase (Postgres) — the browser talks to it directly with the public anon key
- **Hosting:** Cloudflare Pages (static, never sleeps)

Screens: **Dashboard** (totals, filters, revenue chart), **Records** (search + soft-void),
**Add/Edit entry**, **Pricing** (default + date-specific prices), **Profile**.

The UI is a dark, premium fintech style (ink-navy with lime/mint accents, Space Grotesk numerals,
a gradient balance hero, and a raised center-FAB tab bar).

---

## 0. Preview it now (no setup)

Want to see the app with sample data before wiring up Supabase? Run it in **demo mode**:

```bash
npm install
# PowerShell:  $env:VITE_DEMO='1'; npm run dev
# macOS/Linux: VITE_DEMO=1 npm run dev
```

Everything works against an in-memory sample dataset (nothing is saved). Leave `VITE_DEMO`
unset for real use.

---

## 1. One-time setup

### A. Create the database (Supabase)
1. Create a free account at https://supabase.com and click **New project**. Pick a region near you.
2. When it's ready, open **SQL Editor → New query**, paste the entire contents of
   [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   - You should end with **2 rows** in `pricing_defaults` (car = 50, bike = 20 — edit later in the app).
3. Open **Project Settings → API** and copy two values:
   - **Project URL**
   - **anon public** key (the one labeled *anon* / *public* — **not** the service_role key)

### B. Add your keys locally
Copy `.env.example` to `.env.local` and fill in the two values:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_APP_PIN=            # optional; leave blank for no lock screen
```

### C. Install & run
```bash
npm install
npm run dev
```
Open http://localhost:5173.

---

## 2. Deploy free (Cloudflare Pages)

1. Push this project to a **GitHub** repo.
2. Go to https://dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git**,
   and select the repo.
3. Build settings:
   - **Framework preset:** Vite (or None)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add **Environment variables** (for **Production** and **Preview**):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_PIN` (optional)
   > These are read at **build time** — after changing any of them you must **re-deploy**.
5. Deploy. You get a URL like `https://your-app.pages.dev`. Every push to the main branch
   auto-deploys. `public/_redirects` handles SPA routing.

Share that URL with your 2–4 people. On each phone:
- **iPhone (Safari):** open the URL → **Share** → **Add to Home Screen**.
- **Android (Chrome):** open the URL → menu → **Install app** / **Add to Home screen**.

---

## 3. Will it "get stuck"? (staying live)

- **Cloudflare Pages** is a static CDN — it never sleeps and has no cold start. Your ~10-hours-a-day
  usage is fine.
- **Supabase** free projects only pause after **7 full days of *no* activity**. Daily use for
  10–15 days will never trigger that. If the app might sit unused for a whole week afterward and you
  want it to survive, add a weekly keep-alive (e.g. a Cloudflare Cron Worker that runs a trivial
  query), or upgrade Supabase to a paid tier.

---

## 4. Security note (important)

You chose **no login**, so anyone with the URL can view and add records. Safeguards built in:
- **Records can never be deleted** — only *voided* (they stay in the ledger, flagged, and drop out
  of totals). This is enforced in the database (no delete permission on `parking_entries`).
- An **optional PIN gate** (`VITE_APP_PIN`) deters casual access. It is *not* real security — the PIN
  ships inside the app's code.
- The Supabase **anon key is meant to be public**; it is safe only because Row Level Security limits
  what it can do. **Never** put the `service_role` key in this app or any `VITE_*` variable.

Want it properly locked down later? Turning on Supabase Auth (per-person email + password) and
tightening the RLS policies is an additive change — no screens need to be rebuilt.

---

## 5. Customizing

- **Currency:** default is INR (`₹`). Change `CURRENCY` in [`src/lib/money.js`](src/lib/money.js).
- **Prices:** set default car/bike prices and date-specific overrides on the **Pricing** screen.
- **App icon:** edit the SVG in [`scripts/generate-icons.mjs`](scripts/generate-icons.mjs), then
  `npm i -D sharp && node scripts/generate-icons.mjs && npm uninstall sharp` to regenerate the PNGs.

---

## 6. Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server (service worker disabled) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally (test PWA install/offline here) |
