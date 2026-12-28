# First Ninety

A meeting companion for a new manager's first 90 days: timed agendas for 1:1s with your manager, 1:1s with direct reports and team meetings, with notes and a record of every promise.

**App:** https://khaled-hamad.github.io/first-ninety/

## Privacy

The code is public. The notes are not.

- Everything you type is encrypted in your browser with AES-256-GCM. The key is derived from your passphrase (PBKDF2, SHA-256, 600,000 rounds) and is never stored.
- There is no server, account, analytics, API key or third-party request. The page's security policy blocks it from sending data anywhere (`connect-src 'none'`).
- Anyone can open the website, but they only get an empty notebook in their own browser.
- The app locks itself when you stop using it.

What this doesn't cover: a weak passphrase, a compromised device or browser extension, or someone using the notebook while it is unlocked. A forgotten passphrase can't be recovered.

**Never commit a backup file.** `.gitignore` excludes them by name. Clearing browser data deletes the notebook, so save backups from Settings and keep them somewhere private.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. There is nothing to install or build.

## Change the content

Every agenda, question and piece of wording is in `js/plan.js`. Answers are stored with their question, so changing the list doesn't mix up old notes.

After changing any file, raise the version everywhere so browsers never mix old and new files (this example goes from 3 to 4):

```sh
sed -i 's/?v=3/?v=4/g' index.html sw.js js/*.js && sed -i 's/first-ninety-v3/first-ninety-v4/' sw.js
```

## Touch gestures

- Drag a sheet down by its handle to dismiss it. You can catch it mid-flight and pull it back.
- In "One step at a time", swipe left and right between steps.
- Swipe a promise right to mark it kept, or left to delete it. Both can be undone.

Every gesture also has a button. The physics are in `js/motion.js`, and the reduced motion setting is respected.

The typeface is Schibsted Grotesk, under the SIL Open Font License (`fonts/OFL.txt`).
