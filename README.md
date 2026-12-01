# Sunday Swap

Neighbors each cook one big meal and share it. Everyone cooks less.
All exchange happens on Sunday.

## What works now

- Post your meal for this Sunday, with diet tags, shares and a pickup time.
- Claim a share of a neighbor's meal.
- Each meal checks your household's diets (vegetarian, pescatarian, everything).
- Sunday pickup schedule.

Data is stored on the device only, with sample families. The shared backend is next.

## Stack

- **React + Vite + TypeScript**, installable as a **PWA**.
- **Supabase** (next): logins and one shared board per group. Schema draft in `supabase/schema.sql`.
- **Vercel**: hosting.
- **Capacitor** (later): wraps the same app for the Apple App Store.

## Run it

```sh
npm install
npm run dev     # local dev server
npm test        # diet-fit logic tests
npm run build   # production build in dist/
```

## Colors

The palette lives at the top of `src/index.css` (`--color-1` to `--color-5`).
