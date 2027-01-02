# Manager360 website (preview)

A separate website version of the app, with its own backend. The live app in the folder above does not use anything here.

- `src/` the site (React, TypeScript, Vite). `supabase/` the database rules and the reminder function.
- Records are sealed in the browser with a passphrase before they are saved. The server never gets the passphrase, names, notes or numbers.
- `npm run dev`, `npm run build` (needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`), `npm run demo` for one page with a made-up team.
- `npm test` for the core. `tests/ui.mjs` clicks through the sample. `tests/e2e.mjs` runs the built site against a local Postgres with PostgREST.
- `tests/files.mjs` saves every kind of file from the sample and brings a workbook back. Documents are built once as plain blocks (`src/lib/files/books.ts`) and shown on the page, or written as Word, PowerPoint and Excel in the browser.
- `scripts/engine.mjs` bundles the current app's own file builders, charts, Excel templates and importers (`../workbench-src/src`) as a separate script that loads only when needed. `src/lib/old.ts` turns the site's records into the app's shape and back. Run `tests/all-files.mjs` after changing either.
- `src/lib/files/office.ts` is the last step for every PowerPoint and Word file. It gives the slides and the speaker notes a theme each, because PowerPoint refuses a file where they share one. Any new way to make a file must go through it. LibreOffice opening a file is not proof that Office will.
- `scripts/more.mjs` and `scripts/prep.mjs` write `src/more.json` and `src/prep.json` from the app's own lists. Don't edit those two by hand.
- Team records beyond the first 90 days sit in the optional `more` part of the records (`src/lib/more.ts`), with the current app's field names.
- `tests/safety.mjs` checks the second step, passkeys, locking and folder backups against a local GoTrue.
- `tests/tap.mjs` checks that one tap counts as both steps only when it should. `supabase/functions/tap` decides that.
- `supabase/lost-phone.sql` removes a person's second step when the phone and the setup key are both gone.
- Sign-in is by invitation: add the address to `private.invites` in the database, never in this repository.
- `claude-page/index.html` is the owner's private page on claude.ai for improving speeches, documents and articles on their own Claude plan. It is published separately, and the site only links to it. `tests/claude-page.mjs` clicks through it with a made-up answer.

## Home

The site opens on Home: the weather, four numbers, a currency converter, the plan and goals, KPIs, 1:1s, and one true line for every other page. Home is for looking, Today is for working through the list.
- `src/lib/glance.ts` and `src/lib/now.ts` hold what Home says, `src/pages/home.tsx`, `src/ui/sky.tsx`, `src/ui/money.tsx` and `src/home.css` how it looks. Today uses `now.ts` too, so both always count the same.
- `src/lib/outside.ts` is the only place that asks other services: `api.open-meteo.com` (weather, free for non-commercial use, CC BY 4.0) and `open.er-api.com` (daily reference rates, free with a link). Both credits must stay on the page, and both hosts must stay in `connect-src` in `vercel.json`. The requests carry a city's rounded position or nothing. They see the visitor's internet address and the site's address, which Settings says.
- Answers are kept in `localStorage` (`manager360.outside`), weather for up to six hours and rates until newer ones come. Signing out removes them. The city is `prefs.city` in the sealed records, `"off"` hides the weather, and nothing means Cairo. Cities are a list in the site (`src/lib/cities.ts`), so looking for one sends nothing.
- The preview page can't reach other sites and shows made-up numbers, labelled as such. Checks: `tests/outside.test.ts`, `tests/home.mjs <built site>`.

## Graphics and movement

- `src/ui/scene.tsx` draws the landscape behind the dark panels, the figure, the flag and the goal hills. `src/ui/art.tsx` holds the small drawings for page headers and empty pages. Everything is drawn in code, so there are no image files.
- `src/ui/motion.ts` and `src/motion.css` hold all movement. Long entrances play once per page and visit, and the landscape comes to rest after about 20 seconds. Pages opened from the keyboard change at once.
- A panel without the 90-day line uses `<Back seed />`. Use `calm` behind numbers and charts, and `fade` where words sit on the left.
- The light follows the real hour (`light.ts`, `src/ui/hour.ts`): rose at dawn, clear by day, orange at dusk, moonlit at night, and it moves on while a page stays open. Without 3D the panel on Home takes the same four moods.
- With "reduce motion" on, nothing moves and every value shows at once. `tests/motion.mjs` checks that, along with quick clicking and the rest state.
- Locking never animates, so records leave the screen at once.
- `?new=1` in the preview's address opens an empty workspace that starts in one day.

## The 3D landscape

- `src/world/` holds one landscape, drawn with three.js, that every page shares: a mountain at a lake, with rock, snow, grass and forest. Its height stands for the 90 days. Snow lies on every day to come and has melted up to today, where a line of light runs around the mountain. Meetings are flags on the trail. The team stands by the shore as hikers, each on one stone for every 1:1 held. KPIs are towers of stones with a ring at the target, goals are small mountains whose snow line is their progress, promises are lanterns. Each finished quarter takes the snow off a mountain on the horizon.
- The ground is real erosion: `node scripts/mountain.mjs` shapes it, lets 150,000 drops of rain run down and writes `ground.ts`. `terrain.ts` unpacks it and knows the height anywhere, the trail and the spots. Surfaces, water, air and sky are worked out in `mats.ts`, shapes of things in `stuff.ts`. There are no picture files, so nothing has to be fetched or licensed.
- Three levels: high (mirror lake, glow, 4,400 trees), mid (smaller mirror, 2,400 trees) and low (no shadows or mirror). `?tier=high|mid|low` picks one for a look.
- `host.tsx` is small and always loaded. It decides whether a device gets the landscape, fetches `scene.ts` with three.js as a file of its own (about 250 kB packed, a third of it the ground), and measures how much of the window is free. `poses.ts` says where the camera stands for each page. `view.ts` turns the records into shapes and passes on ids and numbers, never names.
- Everything 3D in the style sheet hangs on `<html data-world>`. Without it the site is the flat one, unchanged. That happens with "3D landscape" switched off in Settings, without real graphics, with data saving on, with under 3 GB of memory, or after the picture stayed slow. Before that it first draws fewer pixels and then drops the shadows.
- The light follows the real hour (`light.ts`, `src/ui/hour.ts`): rose at dawn, clear by day, orange at dusk, moonlit at night, and it moves on while a page stays open. Without 3D the panel on Home takes the same four moods.
- With "reduce motion" on, the landscape is a still picture. Otherwise it comes to rest about 26 seconds after the last movement. Locking takes the records and labels out at once.
- A page that wants the open stage puts `data-stage` on its top part. What follows lies on the sheet.
- To try things: `?3d=on` or `?3d=off`, and `?hour=6` for the light of another hour. `tests/world.mjs` needs a build for `http://localhost:5600`. It runs on software graphics, so it can't say how fast a real device is.
- three.js is under the MIT licence, kept in `public/licences.txt`.

## Periods, quarters and years

- `src/lib/period.ts` names and moves periods, `slice.ts` gives the records as they were in one, and `results.ts` works out what the Results page and its files show. Anything that reads the records can work on a slice without knowing about periods, inside `asOf(last day, ...)`.
- `src/lib/hist.ts` keeps what is overwritten in place (goal progress, KPI targets, skill levels, closing dates). It runs after every edit and only adds `more.hist`, so older records open unchanged. What was not recorded is shown as missing, never guessed.
- `src/lib/rounds.ts` holds the steps of a quarter. From day 91 the plan, Today and the reminders follow it. The first 90 days stay as a closed part of the plan.
- A made-up team two years in: add `?years` to the preview's address, or search for "two years later". `tests/periods.test.ts` and `tests/periods.mjs` use it. Five years of records take about 70 KB packed, and the limit is 8 MB.

## Details that hold everywhere

`src/polish.css` loads last: fields, folding rows, sheets, touch sizes, contrast.
- A dialog never loses typing: closing with text that isn't saved asks first. Boxes that save by themselves carry `data-auto` and don't ask. On a phone the top edge of a sheet can be pulled down. Search, and anything opened from the keyboard, appears without movement.
- On a phone, a save that failed or is waiting for a connection shows at the top of every page (`.unsent`), because the menu that says it is hidden.
- On touch screens a control is at least 40 px high, with its hit area extended where it looks smaller.
- Pages other than Home and Today load on their own (`src/lib/late.tsx`). While the passphrase is typed or the workspace is open, everything else follows in the background, so it all works offline and in a tab that outlives a new version. A new page belongs in the list at the top of `src/app.tsx`. Style sheets are only named in `src/main.tsx`. Check: `tests/late.mjs <built site>`.
- Insights leaves out measures without data and lists them by name (`src/lib/prune.ts`). A real zero stays.
