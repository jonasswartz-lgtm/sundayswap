# Ladle One

Neighbors each cook one big meal and share it. Everyone cooks less.
All exchange happens on Sunday.

## What works now

- Post your meal for this Sunday, with diet tags, shares and a pickup time.
- Claim a share of a neighbor's meal.
- Each meal checks your household's diets (vegetarian, pescatarian, everything).
- Sunday pickup schedule.

- Email sign-in (magic link). Start a group, or join one with a 6-letter invite code.
- One shared, live board per group. Each family edits its own members and diets.

Without Supabase settings, the app runs as a local demo with sample families.

## Stack

- **React + Vite + TypeScript**, installable as a **PWA**.
- **Supabase**: logins, shared data, live updates. Schema and access rules in `supabase/migrations/`.
- **Vercel**: hosting.
- **Capacitor** (later): wraps the same app for the Apple App Store.

## Run it

```sh
npm install
cp .env.example .env.local   # add Supabase URL + publishable key, or leave empty for the demo
npm run dev     # local dev server
npm test        # diet-fit logic tests
npm run build   # production build in dist/
```

## Colors

The palette lives at the top of `src/index.css` (`--color-1` to `--color-5`).

## Renaming

The app name lives in `src/config.ts` (`APP_NAME`), `index.html` and the manifest in `vite.config.ts`.
Logo files are in `public/brand/`.
