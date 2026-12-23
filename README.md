# Zu zweit

A small web app for two people who live apart: two skies with the real hour and weather, days until they meet, "thinking of you", a question and a photo a day, letters for later, and a diary of it all. German and English.

Try it: `npm start`, then open http://localhost:4330. Without a server in `js/config.js` (or with `?demo`) it runs as a trial version and saves nothing. `?demo&empty` shows the first day.

Tests: `npm install && npm test`. The database rules are tested in a real Postgres inside Node (PGlite).

## How it works
- No build step. `npm run vendor` refreshes `vendor/` and `fonts/` from the pinned packages.
- All data lives in the database schema `zz`, which the Data API does not expose. The site only calls `public.zz_*`; each function checks that the caller is one of the two members. What the other wrote is held back by the database until both are in.
- `js/questions.js`: only add at the end, never move or delete. The number is saved with the answers.
- Weather and towns: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), rounded coordinates only.

## Going online
1. Apply `supabase/migrations/`, deploy the function `zz-push` without JWT check (it has its own password).
2. In `zz.config` set `push_url`, `push_key` (publishable key) and `push_secret` (64 random hex characters); call the function once with the kind `setup` to make the sender key.
3. Add both accounts to `zz.members` (seat 1 and 2). There is no sign-up form.
4. Fill in `js/config.js` and add the server's address to `connect-src` in `index.html`.
