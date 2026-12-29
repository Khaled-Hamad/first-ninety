# Manager 360, with your first 90 days

A private workbench for a manager: team records, 1:1s, reviews, skills, leave and leadership reporting, plus a plan for the first 90 days in a new role with every 1:1 question, ready-to-send messages and a record of every promise.

**App:** https://khaled-hamad.github.io/first-ninety/

## Privacy

The code is public. The notebook is not.

- **Sign-in:** Google sign-in through Firebase. The database rules only allow the owner's verified account (`firestore.rules` shows their shape).
- **Encryption:** everything is encrypted in the browser with AES-256-GCM before it is stored or synced. The key comes from a passphrase (PBKDF2, SHA-256, 600,000 rounds) that is never stored or sent. The database only holds encrypted text.
- **Isolation:** Google's sign-in script runs only on `signin.html`, which never holds any notes. The app itself loads no third-party scripts, and its security policy only lets it contact Firebase.
- **Team records** save through the same encryption and only open inside the unlocked app.

`js/config.js` holds the Firebase project's identifiers. They are public by design and grant no access.

What this doesn't cover: a weak passphrase, a compromised device or browser extension, someone using the app while it is unlocked, and files you export or copy out, which are not encrypted. A forgotten passphrase can't be recovered.

**Never commit a backup or an export.** Real people's records may also be covered by your employer's rules, so check those first.

## Sync, versions and the front page

- `index.html` is the public front page. The app itself is `app.html`; people who already use it on a device go straight there. Add `?home` to see the front page anyway.
- `js/cloud.js` syncs by itself, and looks for changes from other devices twice a minute while the app is on screen.
- `js/merge3.js` combines the cloud and this device when both changed. It compares each with the last copy they agreed on, and asks only when the same detail was changed differently in both places.
- `js/history.js` keeps earlier versions, sealed like everything else, in the cloud and on the device: about one an hour, thinned to daily for a month and weekly for half a year. Named versions stay.
- Each device can keep records in the cloud and locally, in the cloud only (removed at lock), or locally only (sync paused).

## How it fits together

Manager 360 (`workbench/`) draws the whole app. The first-90-days screens (`js/`) are built next to the decrypted notes and placed inside it as ordinary Manager 360 screens, using its colours, controls and themes. `js/merge.js` keeps both in step:

- People: name, role, start date and whether they have left the team
- Finished 1:1s, with every question and answer
- Promises and action items
- Your own name, role, team, manager and first day

Each side remembers what it last agreed on, so a change or a deletion is only passed on by the side where it happened. The sample team is never linked to real people.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Change the content

- `js/plan.js`: meetings, agendas and wording
- `js/prep-data.js`: checklists, messages, the 90-day plan and the first 1:1 questions

Answers are stored with their question, so changing the lists doesn't mix up old notes.

After changing any file, raise the version everywhere so browsers never mix old and new files (this example goes from 7 to 8):

```sh
sed -i 's/?v=7/?v=8/g' index.html app.html 404.html signin.html sw.js js/*.js workbench-src/build.py workbench/index.html && sed -i 's/first-ninety-v7/first-ninety-v8/' sw.js
```

Manager 360 is built from `workbench-src/`: run `npm install` there, then `python3 build.py`. `vendor/` holds Firebase's authentication library, bundled with esbuild.

## Touch gestures

- Drag a sheet down by its handle to dismiss it. You can catch it mid-flight and pull it back.
- In "One step", swipe left and right between steps.
- Swipe a promise right to mark it kept, or left to delete it. Both can be undone.

Every gesture also has a button, and the reduced motion setting is respected.

## Licences

The front page's typeface is Commissioner, under the SIL Open Font License (`fonts/OFL.txt`). Manager 360: MIT (`workbench-src/LICENSE`). JSZip, PptxGenJS and docx: MIT. Firebase JS SDK: Apache 2.0.
