# Tech

## Stack
- Vanilla JS ES6 modules, no build step, no bundler
- Firebase JS SDK v9.6.10 loaded from CDN
- Bootstrap 5 (CDN) for UI components and collapse
- Firebase: Auth, Firestore, Hosting

## Security Rules
- All user data in innerHTML must go through `escapeHtml()` in workout-renderer.js — includes strings AND numeric fields (load, reps) since Firestore has no schema validation
- Firestore rules in `firestore.rules` — deploy with `firebase deploy --only firestore:rules`
- publicLinks uses `allow get` (not `allow read`) to prevent collection enumeration

## Local Dev
- Firebase Emulators — `./tools/dev.sh` for one-command setup
- `firebase-init.js` auto-detects localhost → connects to emulators
- Emulator data is in-memory, re-import after restart
- Import tool uses `Authorization: Bearer owner` header to bypass emulator security rules

## Gotchas
- Bootstrap collapse works on `<tbody>` (display toggle) but animation is snappy, not smooth
- `new Date("December 14, 2024")` parses as UTC midnight — use `getUTCDate()` and `timeZone: 'UTC'` to avoid off-by-one in negative UTC timezones
- Separate `<table>` elements for sub-sections cause column misalignment — use multiple `<tbody>` in one `<table>`
- Cross-routine rows must emit same number of `<td>` as header (including Action column when canDelete=true)
- `collapseCounter` is module-level, never resets — IDs stay unique across re-renders
- `UID` is a readonly shell variable — use `TEST_UID` in scripts

## Deployment & Migration Rules
- Schema changes that remove fallbacks (e.g., removing `|| workout.type`) MUST migrate prod data BEFORE deploying the code that removes the fallback
- Local backup migration is NOT sufficient — prod Firestore must be migrated separately via browser console script or admin SDK
- Always include ALL schema migrations in a single browser fix script (don't split `isWarmup→setType` and `type→routineName` into separate steps)
- Dry-run first, review output, then apply — never auto-apply in prod
- Export a backup before any prod data migration
- Hevy paste format changes over time (e.g., `[Warm-up]` → `[Warmup]`) — parser must handle variations with regex, not exact string match
- NEVER infer warmup status from load patterns — a load can be warmup in one session and working in another. Only trust explicit tags (`[Warmup]` in paste) or API data (`type: "warmup"`). Use `browser-validate-data.js` with Hevy API as source of truth for corrections.
