# CLAUDE.md: trip-planner

Handover notes for Claude Code. This repository is public, so nothing about a
real trip (share keys, bookings, prices, people's details) goes in it.

## What this is

A small shared trip planner. Several people open one share link and add
suggestions (food, sights, onsen, and so on). Each suggestion can stay an
idea, be placed on a day with an optional time, be marked with ♥ by anyone
interested, and move through idea, planned, booked, done and skipped. There
are three views: a calendar of the trip's days, a single day (that day's plan
plus ideas for the cities it covers), and a filterable list of every
suggestion.

- Live: https://mw0103.github.io/trip-planner/ (GitHub Pages, deployed on every push to `main`)
- Backend: Firebase Firestore on the free Spark plan, project `trip-planner-dd9e3`
- There is no server code. It is a static React app that talks to Firestore directly.

## Commands

```sh
npm ci
npm run dev       # local mode (localStorage); see "Saving modes"
npm test          # vitest: unit + jsdom UI tests (25 tests at handover)
npm run build     # tsc -b, then vite build into dist/
npm run preview   # serve dist/ (this build uses Firestore)
```

Node 22 is what CI uses. Before you call a change done, run `npm test` and
`npm run build`. Check UI changes in a real browser too, at desktop width
and at about 500 px wide, because phones get a different layout (see
`styles.css` at 760px).

## Stack

Vite 8, React 19, TypeScript 7 (`noEmit`, types `vite/client` and `node`),
vitest 5 with jsdom, @testing-library/react and user-event. The only
runtime dependencies are react, react-dom and firebase. The Firebase SDK is
lazy-loaded (`import('./firestore')`), so local mode doesn't ship it: about
244 kB for the main chunk and about 483 kB for the Firestore chunk.

## Layout

```
src/
  types.ts          Trip, Item, CATEGORIES, STATUSES
  dates.ts          UTC string date math (YYYY-MM-DD only; no Date-in-local-tz bugs)
  model.ts          pure logic: city matching, mergeItems, sort, ids, normalizeItem, isValidItem
  route.ts          hash router: #trip=KEY&view=calendar|day|list&date=YYYY-MM-DD
  App.tsx           shell: welcome, load/error states, header, menu, import/export
  store/
    types.ts        TripStore interface (subscribe, saveTrip, saveItem)
    index.ts        picks the store; holds the published Firebase web config
    local.ts        LocalStore (localStorage key tripplanner:v1:local)
    firestore.ts    FirestoreStore (onSnapshot on trip doc + items subcollection)
  views/            CalendarView, DayView, ListView, ItemEditor, TripEditor, WhoAreYou, common
  styles.css        light/dark themes, 760px mobile breakpoint
firestore.rules     security rules (must be published by hand in the Firebase console)
.github/workflows/pages.yml   npm ci, test, build, deploy to Pages
```

## Data model

- `trips/{tripKey}` holds the `Trip`: name, start, end, `days` (date to
  place label, such as "Kyoto → Osaka"), travelers and updatedAt.
- `trips/{tripKey}/items/{id}` holds one `Item`: title, category, city,
  notes, link, suggestedBy, `date|null`, `time|null`, `durationMin|null`,
  status, `interested[]`, createdAt, updatedAt and `deleted?`.
- A day label can name several places, separated by `→`, `->` or `/`.
  `placesOf` splits it, so a travel day shows ideas for both cities.
- There is no account system. The user's name is stored in localStorage
  `tripplanner:me` and picked on the who-are-you screen. The last trip
  opened is stored in `tripplanner:lastTrip`, so the bare URL reopens it.

## Saving modes

`store/index.ts` decides the mode:

- **Production builds** (`import.meta.env.PROD`) use the `PUBLISHED`
  Firebase web config in that file, so the live site is shared. A Firebase
  web config is public by design. The rules protect the data, not the key.
- **Dev and tests** use LocalStore unless `VITE_FIREBASE_API_KEY` and
  `VITE_FIREBASE_PROJECT_ID` are set, for example in `.env.local`, which is
  gitignored. Keep it this way so the tests never touch the real database.
- The workflow still passes `vars.FIREBASE_*` through as `VITE_FIREBASE_*`.
  If those repository variables are set, they override `PUBLISHED`.

## Access model and invariants (don't break these)

1. **The share key is the only access control.** `newTripKey()` returns 24
   random bytes as base64url, 32 characters. The rules allow `get` on a
   trip but never `list` on `trips/`, so nobody can enumerate trips.
2. **There are no hard deletes.** Removing an item sets `deleted: true` and
   bumps `updatedAt`. The rules have no `delete` permission. A soft delete
   syncs like any other edit and can't be undone by an older copy that comes
   back later.
3. **Conflicts are last write wins per item, by `updatedAt`**
   (`mergeItems`). This applies to Export/Import and local merging. Firestore
   writes are whole-document `setDoc` calls.
4. **Imports only take newer items.** Importing a file merges each item only
   when its `updatedAt` is newer, and never deletes anything.
5. **Firestore rejects `undefined`.** `stripUndefined` in `firestore.ts`
   handles that, so keep optional fields `null` or absent and never
   `undefined`.
6. **Changing `firestore.rules` doesn't deploy it.** Paste the file into
   Firebase console → Firestore → Rules and publish. There is a test in
   `App.test.tsx` that guards some of the rules' shape.

## Known gaps and good next steps (ranked)

1. **♥ races.** Interest is saved as a whole `interested` array through
   `setDoc`. If two people tap ♥ on the same item within a second or so,
   one tap can be lost. Fix it with `updateDoc` plus `arrayUnion`/
   `arrayRemove` for interest, and consider field-level `updateDoc` for
   edits in general.
2. **Stale overwrites aren't blocked server-side.** The rules check that
   `updatedAt` is an int, not that it is newer than the stored value. A
   client with an old copy can overwrite a newer item. Add
   `request.resource.data.updatedAt >= resource.data.updatedAt` on
   update, and test it with the Firestore emulator.
3. **FirestoreStore has no automated tests.** It was verified by hand on
   Dec 13, 2026: an item written via REST appeared live in the UI, a ♥ in
   the UI landed in Firestore, and a soft delete via REST disappeared live.
   Adding `@firebase/rules-unit-testing` with the emulator would cover both
   the store and the rules.
4. **The rules don't check enum fields.** `category`, `status` and the
   `days` values aren't validated, and the client drops invalid items
   (`isValidItem`). Tighten the rules if that matters.
5. **No offline cache.** Consider `persistentLocalCache` from
   firebase/firestore, so the app works on a train in Japan and syncs later.
6. **API key restriction.** In Google Cloud console, restrict the browser
   key to the `https://mw0103.github.io/*` referrer. This is optional
   hardening.
7. **Soft-deleted items pile up forever.** That's fine at this size.

## Product context

The app is for one couple and a friend planning a two-and-a-half-week trip.
Optimize for adding an idea from a phone in a few taps and for seeing what
a given day looks like. Don't add accounts, roles or a backend server
unless there is a concrete need, because the share-link model is
deliberate.

## Conventions

- Keep pure logic in `model.ts` and `dates.ts` and test it there. Views
  stay thin.
- Dates are `YYYY-MM-DD` strings handled with UTC math in `dates.ts`.
  Don't use `new Date()` in local time.
- Use accessible names for anything a test needs to find (aria-labels on
  grid cells, dialogs labeled "Add a suggestion" and "Edit suggestion").
- Make small, reviewable commits on `main`. Pages deploys every push.
