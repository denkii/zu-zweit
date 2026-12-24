# Zu zweit

A small web app for two people who live apart. Two glass drops hang in two living skies with the real hour and weather, and grow together as the day they meet comes closer. "Thinking of you" flies over as a comet and stays as a star, a finger on the sky shines on the other phone too, a question and a photo a day, letters with a wax seal, a date of the week with thirteen small games to play live or one after the other, a constellation of the days they were both there, plans, and a small admin area with own questions and email. German and English.

Try it: `npm start`, then open http://localhost:4330. Without a server in `js/config.js` (or with `?demo`) it runs as a trial version and saves nothing. `?demo&empty` shows the first day.

Tests: `npm install && npm test`. The database rules are tested in a real Postgres inside Node (PGlite).

## How it works
- No build step. `npm run vendor` refreshes `vendor/` and `fonts/` from the pinned packages.
- All data lives in the database schema `zz`, which the Data API does not expose. The site only calls `public.zz_*`; each function checks that the caller is one of the two members. What the other wrote is held back by the database until both are in.
- `js/questions.js`: only add at the end, never move or delete. The number is saved with the answers.
- The sky and the glass drops are drawn by the graphics chip (`js/heaven.js`, WebGL 2, two passes). Without it the page shows a plain evening sky.
- Moods live in `js/moods.js`; a new one also needs its name in the check on `zz.members` (a test compares both).
- The look (`js/looks.js`, page "App gestalten") belongs to each person and is saved in the account. The other one only gets the seal, because it is on the letters. Every colour somebody picks gets letters that stay readable.
- Northern lights, petals and the milky way are a second, bigger sky program that is only made when somebody chooses such a sky.
- Movement: [GSAP](https://gsap.com) (its own free licence) and [Lenis](https://github.com/darkroomengineering/lenis) (MIT), both in `vendor/`. The sparks follow an idea from [React Bits](https://reactbits.dev), written anew. People who asked their device for less motion or less transparency get a calm, solid version.
- Being there at the same time: a private Realtime channel that only the two members may join. Nothing of it is stored.
- Last online: one time per person, updated every half minute while the app is open. It is mutual: whoever hides it does not see the other one's either, and then nothing is stored.
- Dates (`js/dates.js` contents, `js/games.js` rules, `js/views/game.js` pages): a finished game opens its next round by itself; the result waits until each of the two has seen it, then the page goes on after a short countdown. Every Monday the games nobody is in the middle of get a new round too. Both phones deal the same cards from the number of the round, so in the lists only add at the end, never move or delete. The database holds back what the other one picked, and every secret, until it is time. Everything that counts goes through the database; the live channel only carries lights and lines.
- The admin area sees numbers, never hidden answers or sealed letters. The other one is told who the admin is.
- Weather and towns: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), rounded coordinates only.

## Going online
1. Apply `supabase/migrations/` in order, deploy the functions `zz-push` (it also has its own password) and `zz-mail`, both with JWT check (the publishable key passes it; `zz-mail` needs `BREVO_API_KEY` and `MAIL_FROM`, or `RESEND_API_KEY` and `RESULT_FROM`).
2. In `zz.config` set `push_url`, `push_key` (publishable key) and `push_secret` (64 random hex characters); call the function once with the kind `setup` to make the sender key.
3. Add both accounts to `zz.members` (seat 1 and 2); `admin = true` opens the admin area. There is no sign-up form.
4. Fill in `js/config.js` and add the server's address (`https://` and `wss://`) to `connect-src` in `index.html`.
