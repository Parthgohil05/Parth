# Publishing Parking Manager (live PWA)

Your Supabase backend is already set up (schema created, prices seeded). You only need to
publish the frontend. It's a static site, so **Cloudflare Pages** is ideal — free, fast, and it
never sleeps.

Whenever you change the app, rebuild first: `npm run build` (creates the `dist/` folder).

---

## Method A — Drag & drop (easiest, no terminal) ⭐

1. Create a free account at https://dash.cloudflare.com (skip if you have one).
2. Go to **Workers & Pages → Create → Pages → Upload assets**.
3. Project name: `parking-manager` → **Create project**.
4. Drag the **`dist`** folder (at `D:\Parth\dist`) onto the upload area → **Deploy site**.
5. You'll get a URL like `https://parking-manager.pages.dev`. That's your live app.

To update later: `npm run build`, then in the project → **Create new deployment** → drag `dist` again.

---

## Method B — One command (Wrangler CLI)

```powershell
npm install -D wrangler
npx wrangler login                       # opens the browser once to connect Cloudflare
npx wrangler pages deploy dist --project-name=parking-manager
```

To update later: `npm run build`, then re-run the last command.

---

## Method C — GitHub + auto-deploy (redeploys on every change)

1. Push this folder to a GitHub repo.
2. Cloudflare **Pages → Connect to Git** → pick the repo.
3. Build command: `npm run build` · Output directory: `dist`.
4. Add **Environment variables** (Production + Preview):
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (from your `.env`).
   Every push then auto-deploys.

> Methods A & B bake the Supabase keys into the build from your local `.env`, so you don't set
> them in Cloudflare. Method C builds on Cloudflare, so you set them there. The anon key is public
> by design (protected by row-level security) — safe to ship.

---

## Install on your phone (Add to Home Screen)

- **iPhone (Safari):** open the URL → Share → **Add to Home Screen** → Add.
- **Android (Chrome):** open the URL → menu (⋮) → **Install app** / Add to Home screen.

It then launches full-screen like a native app, and works for all 2–4 people who have the link.

---

## Optional: custom domain
In the Pages project → **Custom domains** → add your domain and follow the DNS steps.
