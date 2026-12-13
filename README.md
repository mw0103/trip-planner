# Trip planner

A small planner for a group trip. Everyone puts in what they want to do, then you
place ideas on days.

- **Calendar:** every trip day with where you are and what's planned.
- **Day:** one day's plan in time order, plus the unplaced ideas for that day's city.
  Travel days like "Kyoto → Osaka" offer ideas for both.
- **All suggestions:** every idea with filters (place, kind, status, person), sorting
  by most wanted, and a ♥ for "I want to go".

It's a static React app, so GitHub Pages can host it. Nothing about any trip is in
this repository: trips live in Firebase, behind a random share link. The published
site's Firebase web config is in `src/store/index.ts`; that config is meant to be
public, and `firestore.rules` is what protects the data.

## Two ways it saves

| Mode | When | Who sees changes |
| --- | --- | --- |
| Shared (the published site) | Production builds | Everyone with the trip's share link, live. |
| This device only | `npm run dev` and tests, unless `VITE_FIREBASE_*` is set | Only that browser. Export/Import moves ideas between people by file. |

### Setting up the Firebase backend (free Spark plan, no card needed)

1. In the [Firebase console](https://console.firebase.google.com), add a project.
   Google Analytics isn't needed.
2. **Build → Firestore Database → Create database**, in production mode.
3. On the database's **Rules** tab, paste the contents of [`firestore.rules`](firestore.rules)
   and publish.
4. **Project settings → Your apps → Web (</>)**, register an app, and copy
   `apiKey`, `projectId` and `appId` from the config it shows.
5. Put them in `PUBLISHED` in `src/store/index.ts`, or set the repository variables
   `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID` and `FIREBASE_APP_ID`, which override it.
   (A Firebase web config is meant to be public; the rules are what protect data.)
6. Re-run the **Deploy to GitHub Pages** workflow, open the site, start a trip and
   use **⋯ → Copy share link** to send it to the others.

Optional hardening: in Google Cloud console, restrict the API key to your
`https://<user>.github.io/*` referrer.

## Access model, and what not to put in it

Whoever has a trip's link can read and edit that trip. The link carries a 32-character
random key; the Firestore rules refuse to list trips, so a key can't be discovered,
and nothing can be hard-deleted (removals are soft, so they sync instead of being
undone by an older copy). That's fine for ideas and restaurant names. It is not a
place for confirmation numbers, booking references, payment details or anything
you'd mind a forwarded link exposing.

## Develop

```sh
npm ci
npm run dev        # local mode
npm test           # unit + UI tests (jsdom)
npm run build
```

For shared mode locally, put the three values in `.env.local` as
`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
