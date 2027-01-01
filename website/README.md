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

## Periods, quarters and years

- `src/lib/period.ts` names and moves periods, `slice.ts` gives the records as they were in one, and `results.ts` works out what the Results page and its files show. Anything that reads the records can work on a slice without knowing about periods, inside `asOf(last day, ...)`.
- `src/lib/hist.ts` keeps what is overwritten in place (goal progress, KPI targets, skill levels, closing dates). It runs after every edit and only adds `more.hist`, so older records open unchanged. What was not recorded is shown as missing, never guessed.
- `src/lib/rounds.ts` holds the steps of a quarter. From day 91 the plan, Today and the reminders follow it. The first 90 days stay as a closed part of the plan.
- A made-up team two years in: add `?years` to the preview's address, or search for "two years later". `tests/periods.test.ts` and `tests/periods.mjs` use it. Five years of records take about 70 KB packed, and the limit is 8 MB.
