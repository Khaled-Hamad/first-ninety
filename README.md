# Manager360, with your first 90 days

A private workbench for a manager: team records, 1:1s, reviews, skills, leave and leadership reporting, plus a plan for the first 90 days in a new role with every 1:1 question, ready-to-send messages and a record of every promise.

**App:** https://khaled-hamad.github.io/first-ninety/

## Privacy

The code is public. The notebook is not.

- **Sign-in:** Google sign-in through Firebase. The database rules only allow the owner's verified account (`firestore.rules` shows their shape). New accounts are switched off. The app shows the account's name and photo as the profile; the photo loads from Google.
- **Encryption:** everything is encrypted in the browser with AES-256-GCM before it is stored or synced. The key comes from a passphrase (PBKDF2, SHA-256, 600,000 rounds) that is never stored or sent. The database only holds encrypted text.
- **Isolation:** Google's sign-in script runs only on `signin.html`, which never holds any notes. The app itself loads no third-party scripts, and its security policy only lets it contact Firebase.
- **Team records** save through the same encryption and only open inside the unlocked app.

`js/config.js` holds the Firebase project's identifiers. They are public by design and grant no access.

What this doesn't cover: a weak passphrase, a compromised device or browser extension, someone using the app while it is unlocked, and files you export or copy out, which are not encrypted. A forgotten passphrase can't be recovered.

### Unlocking with the device

Optional, per device, off until turned on in **Account & privacy**. A passkey made on the device gives a secret (the WebAuthn PRF extension) after Face ID, a fingerprint or the device PIN. That secret seals the records' encryption key in this browser's storage. The passphrase isn't stored, and none of this is synced. The passphrase is asked for again every 30 days, on new devices, and after it changes. Every site under the same `github.io` address shares browser storage, so only publish pages there that you trust.

### Authenticator codes

Sign-in can also ask for a six-digit code from an authenticator app. This needs Firebase Authentication with Identity Platform, with TOTP switched on. The upgrade can't be undone. In Cloud Shell, as the project's owner (replace `PROJECT`):

```sh
curl -X PATCH "https://identitytoolkit.googleapis.com/admin/v2/projects/PROJECT/config?updateMask=mfa" \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "Content-Type: application/json" -H "X-Goog-User-Project: PROJECT" \
  -d '{"mfa":{"providerConfigs":[{"state":"ENABLED","totpProviderConfig":{"adjacentIntervals":1}}]}}'
```

Codes are optional. **Replace it with a pop-up** (or **Stop the codes**, right after a code) turns them off and sets up unlocking with the device, so sign-in is Google, then Face ID or similar. Google's service has no push or email factor, and text messages need a billing plan.

To use codes, open **Account & privacy > Sign-in code** and set it up. Google allows one authenticator per account, so save the recovery key it shows. That key gets you in without the phone. Only once that screen says "Used for this sign-in" on every device should the last rule in `firestore.rules` be uncommented and published. It makes the database refuse any sign-in without a code.

### Lost authenticator

On the code screen, choose **Use your recovery key**. If that's gone too, the project's owner can reset the authenticator.

Don't delete the user in Firebase: the records belong to that user's ID. Copy the User UID from **Authentication > Users**, then clear its authenticators in Cloud Shell:

```sh
curl -X POST "https://identitytoolkit.googleapis.com/v1/projects/PROJECT/accounts:update" \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "Content-Type: application/json" -H "X-Goog-User-Project: PROJECT" \
  -d '{"localId":"USER_UID","mfa":{}}'
```

Open `signin.html#authenticator`, sign in with Google and set up a new one. Because the project's owner can do this, protect that Google account with 2-Step Verification. The records stay encrypted with the passphrase either way.

**Never commit a backup or an export.** Real people's records may also be covered by your employer's rules, so check those first.

## Sync, versions and the front page

- `index.html` is the public front page. The app itself is `app.html`; people who already use it on a device go straight there. Add `?home` to see the front page anyway.
- `js/cloud.js` syncs by itself, and looks for changes from other devices twice a minute while the app is on screen.
- `js/merge3.js` combines the cloud and this device when both changed. It compares each with the last copy they agreed on, and asks only when the same detail was changed differently in both places.
- `js/history.js` keeps earlier versions, sealed like everything else, in the cloud and on the device: about one an hour, thinned to daily for a month, weekly for half a year and monthly for a year. One is always taken on the first use of each day. Named versions stay.
- `js/backups.js` also writes backup files to a folder on the computer (Chrome or Edge): the last 7 daily, 5 weekly and 12 monthly ones, encrypted with the passphrase. It never touches other files in that folder. The site has no server, so all backups run while the app is open. Older files open with the passphrase they were made with.
- The name on the sign-in page comes from the site's own address (`khaled-hamad.github.io`), and after sign-in from the Google account.
- Each device can keep records in the cloud and locally, in the cloud only (removed at lock), or locally only (sync paused).

## The work around the meetings

`js/work.js` holds three things, and `js/role.js` one. **Your work plan** on the 90-day plan has 42 tasks in five stages and four kinds of work. Their dates count from Day 1, so moving it moves them, and only changes to the starting tasks are stored. **Key people** tracks the people to meet outside the team. **What I'm learning** keeps several people's answers under one question. Late and due tasks also show on Today. `js/role.js` is **Your role**: title, responsibilities, who you report to, who reports to you and what is expected. It's all part of the encrypted notes, so it syncs and is backed up with them.

## KPIs & goals

`workbench-src/src/16-kpis.js` draws one screen from the KPIs and objectives kept with the Leadership view, so nothing is entered twice. Each KPI or key result keeps `reads`, one dated value a day, written whenever its number changes or is entered under **Update numbers**. Live measures with weekly records (1:1s held, pulse, SLA and so on) are charted from those. A trend needs three readings over at least two weeks; an outlook needs four over three weeks and a clear direction, and is a straight line from the last six readings.

The role, the team and the numbers are only known from Day 1, so nothing before it asks for them. From Day 1, Today shows **Find out your role** until all four parts are recorded, for 30 days at most.

`workbench-src/src/17-start.js` holds the first weeks: the "Before you start" card on Today, the setup card, **Start** opening the planned 1:1, and the one-time offer to match the team schedule to the plan's weekend. A skill counts as a single point of failure only once someone has been rated in it. `build.py` puts every `:hover` style behind `(hover: hover)`, so write hover styles as usual.

## Outlook and Teams

There is no link to a Microsoft account, so nothing needs an administrator's approval and the app can't read anything in Microsoft 365.

- **Schedule** and **Follow up** open a filled-in draft in Outlook or Teams, which the person sends. A follow-up is built from promises only, never notes or answers. The text travels in the link, so the browser's history may keep it. Messages too long for a link are copied for pasting. Microsoft documents the Teams links; the Outlook ones are widely used but not documented, so check them if they stop working (`links` in `js/office.js`).
- **Bring in your calendar** reads an `.ics` file and sets the next date and time with each person. **Bring in a transcript** reads a Teams `.vtt` or `.docx` file, suggests follow-ups and saves only the ticked lines. Both files are read in the browser and not kept.
- `js/office.js` holds the links and file readers, and `js/ms.js` the screens.

## How it fits together

Manager360 (`workbench/`) draws the whole app. The first-90-days screens (`js/`) are built next to the decrypted notes and placed inside it as ordinary Manager360 screens, using its colours, controls and themes. `js/merge.js` keeps both in step:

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

After changing any file, raise the version everywhere so browsers never mix old and new files (this example goes from 28 to 29):

```sh
sed -i 's/?v=28/?v=29/g' index.html app.html 404.html signin.html sw.js js/*.js workbench-src/build.py workbench/index.html && sed -i 's/first-ninety-v28/first-ninety-v29/' sw.js
```

Manager360 is built from `workbench-src/`: run `npm install` there, then `python3 build.py`. `vendor/` holds Firebase's authentication library, bundled with esbuild.

## Touch gestures

- Drag a sheet down by its handle to dismiss it. You can catch it mid-flight and pull it back.
- In "One step", swipe left and right between steps.
- Swipe a promise right to mark it kept, or left to delete it. Both can be undone.

Every gesture also has a button, and the reduced motion setting is respected.

## Licences

The front page's typeface is Commissioner, under the SIL Open Font License (`fonts/OFL.txt`). The app's typeface is Instrument Sans, also under the SIL Open Font License, built in from `workbench-src/src/font.css`. Manager360: MIT (`workbench-src/LICENSE`). JSZip, PptxGenJS and docx: MIT. Firebase JS SDK: Apache 2.0.
