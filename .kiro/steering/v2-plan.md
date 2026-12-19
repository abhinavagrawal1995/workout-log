# V2 Plan: Hevy API Integration

## Goal
Add Hevy API sync as a second input method alongside the existing paste workflow. One app, two ways to get data in. Both write to the same Firestore backend. History, sharing, and public links work identically regardless of input method.

## Constraint
V1 paste workflow must remain intact. The refactor extracts the data layer so both input methods use the same DataProvider interface. No separate `v2.html` — the input page gets two tabs (Paste Log / Sync with Hevy).

## Architecture

```
┌──────────────┐     ┌──────────────────┐
│  Paste Tab   │     │   Hevy Tab       │
│  (parser)    │     │   (hevy-sync.js) │
└──────┬───────┘     └───────┬──────────┘
       │                     │
       │                     ▼
       │             ┌───────────────────┐
       │             │ api.hevyapp.com   │
       │             │ (direct fetch,    │
       │             │  CORS allowed)    │
       │             └───────┬───────────┘
       │                     │
       ▼                     ▼
┌─────────────────────────────────────┐
│         Firestore                   │
│   users/{uid}/workouts/{id}         │
│   users/{uid}/settings/hevy         │
└──────────────────┬──────────────────┘
                   │
                   ▼
┌─────────────────────────────────────┐
│       FirestoreProvider             │
│       (single DataProvider)         │
└──────────────────┬──────────────────┘
                   │
                   ▼
┌─────────────────────────────────────┐
│       WorkoutRenderer               │
│       (always reads from Firestore) │
└─────────────────────────────────────┘
```

Key insight: there is only ONE DataProvider (FirestoreProvider). The Hevy sync is a separate write-only module that pushes data INTO Firestore. The renderer always reads FROM Firestore. CORS is not an issue — Hevy allows `*` origins and the `api-key` header.

## Hevy API (v1, api.hevyapp.com)

### Endpoints Used
- `GET /v1/workouts/events?since=DATE&page=N&pageSize=10` — primary sync endpoint, date-filtered
- `GET /v1/workouts/count` — total workout count (for progress counter)
- `GET /v1/exercise_templates?page=N&pageSize=100` — exercise metadata (muscle groups, type)

### CORS
Verified via OPTIONS preflight test: Hevy API returns `Access-Control-Allow-Origin: *` and explicitly allows the `api-key` header. Direct browser `fetch()` works. No proxy needed.

```
Tested: OPTIONS https://api.hevyapp.com/v1/workouts/count
  Origin: http://localhost:5050
  Access-Control-Request-Headers: api-key
Response:
  access-control-allow-origin: *
  access-control-allow-headers: Origin, X-Requested-With, Content-Type, Accept, api-key
  access-control-allow-methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
```
Note: Hevy could change this policy. If they do, a Cloud Function proxy would be needed.

### Auth
- `api-key` header, requires Hevy Pro subscription
- Key obtained at https://hevy.com/settings?developer
- Key stored in Firestore at `users/{uid}/settings/hevy`, read by Cloud Function server-side

### Data Model (Hevy → Ours)
```
Hevy Workout.title           → Workout.routineName
Hevy Workout.start_time      → Workout.date (formatted to match parser output, see Date Format below)
Hevy Workout.id              → Workout.id
Hevy Exercise.title          → split: "Bench Press (Barbell)" → name: "Bench Press", details: "Barbell"
Hevy Exercise.notes          → ExercisePerformance.details (appended if present)
Hevy Set.weight_kg * 2.20462 → Set.load (lbs, rounded to nearest whole number; undefined when 0/null)
Hevy Set.reps                → Set.reps
Hevy Set.duration_seconds    → Set.duration (formatted as "M:SS")
Hevy Set.type == "warmup"    → Set.isWarmup = true (all other types → false)
source                       → "hevy" (added to every synced workout)
```

### Date Format
Adapter MUST produce dates matching the parser's output format. Parser extracts text verbatim before " at " from Hevy paste — producing format: `"DayOfWeek, Mon DD, YYYY"` (e.g., `"Friday, Dec 05, 2025"`).

Verified from existing Firestore data: day is zero-padded, month is abbreviated, day-of-week is included.

Adapter formats ISO timestamps to match:
```js
// Hevy API: "2026-03-08T22:30:54+00:00"
// Target:   "Sunday, Mar 08, 2026"
const d = new Date(start_time);
d.toLocaleDateString('en-US', {
  weekday: 'long', year: 'numeric', month: 'short', day: '2-digit', timeZone: 'UTC'
})
// → "Sunday, Mar 08, 2026"
```
Note: must use UTC timezone to avoid off-by-one date shifts.

### Lbs Rounding
Round to nearest whole number (not 1 decimal). Gym plates are whole numbers. `61.235 kg × 2.20462 = 135.0 lbs` → `135`. This avoids visual inconsistency with paste data and simplifies dedup.

### New Data Available (future use)
- `rpe` (rate of perceived exertion)
- `distance_meters` (cardio)
- `primary_muscle_group` / `secondary_muscle_groups` (from exercise templates)
- Workout duration (`end_time - start_time`)
- Superset grouping (`supersets_id`)
- Webhook: Hevy supports POST webhook on workout save (requires public URL, skipped for now)

## Verified API Findings (tested with real account, 209 workouts)

### Exercise Title Formats
- With equipment: `"Bench Press (Dumbbell)"`, `"Seated Row (Machine)"`, `"Hip Thrust (Barbell)"`
- Without equipment: `"Cable Fly Crossovers"`, `"Straight Leg Deadlift"`, `"Clean"`, `"Plank"`
- Confirmed: splitting on `(...)` matches existing Firestore data exactly

### Weight Values
- Hevy stores internally in kg with high precision: `9.071858188712795` (= 20 lbs)
- `Math.round(kg * 2.20462)` produces exact whole-number lbs matching paste data
- Verified: 9.0719kg→20lbs, 27.2156kg→60lbs, 41.2770kg→91lbs — all match existing data

### Bodyweight/Unloaded Sets
- Hevy uses BOTH `weight_kg: null` AND `weight_kg: 0` for bodyweight/unloaded exercises
- Examples: Pull Up → null, Plank → null, Squat warmup → 0, Machine warmup → 0
- Adapter must treat both as `load: undefined`

### Time-Based Exercises
- Plank: `weight_kg: null, reps: null, duration_seconds: 45`
- Confirmed: maps cleanly to existing domain model's duration-based sets

### Warmup Sets
- Hevy uses `type: "warmup"` — confirmed present in real data
- Mixed sets within exercise: warmup sets first, then normal sets (ordered by index)
- Matches existing app's warmup/working set separation

### Date Format
- Existing Firestore dates: `"Friday, Dec 05, 2025"` (DayOfWeek, Mon DD, YYYY, zero-padded day)
- Parser extracts verbatim from Hevy paste text before " at "
- Adapter must format ISO timestamps to match this exact pattern

### Events Endpoint
- `GET /v1/workouts/events?since=2026-04-08T00:00:00Z` works correctly
- Returns full workout objects with `type: "updated"` wrapper
- Confirmed: viable for date-filtered sync

### Pagination
- 209 workouts, pageSize max 10 → 21 pages for full sync
- Events endpoint also paginated (pageSize max 10)
- At 100 req/min rate limit: full sync ~13 seconds

## Domain Model Change
Add `source` field to Workout:
```
@property {string} [source] — "paste", "hevy", or undefined (legacy data treated as paste)
```
- Parser sets `source: "paste"`
- Hevy adapter sets `source: "hevy"`
- Existing Firestore data has no source field → treated as paste
- Renderer uses `source` to determine delete behavior

## Phases

### Phase 0: Refactor v1 — Extract DataProvider
No functionality changes. Pure code reorganization. Cache clearing is NOT added here (deferred to Phase 1).

1. Create `js/data/data-provider.js` — interface contract (JSDoc typedef)
   - `getWorkouts({ uid, page } = {})` → `Promise<Workout[]>` — options object, both optional
   - `deleteWorkout(id)` → `Promise<void>`
   - `saveWorkout(workout)` → `Promise<string>` (returns new ID; accepts partial Workout without `id`)
   - `hasDuplicate(date, routineName)` → `Promise<boolean>`
   - `getUserId()` → `string|null` (null means not authenticated — callers must guard)
   - `canDelete` → `boolean`
   - `isAuthenticated()` → `boolean`

2. Create `js/data/firestore-provider.js` — extract all Firestore operations from:
   - `workout-renderer.js` (getDocs query, deleteDoc)
   - `workout-logger.js` (addDoc, duplicate check)

3. Refactor `WorkoutRenderer`:
   - Remove `import { auth, db }` and Firestore SDK imports
   - Constructor takes `DataProvider` parameter
   - `renderHistory()` → calls `this.dataProvider.getWorkouts()`
   - `renderHistoryPublic(uid)` → calls `this.dataProvider.getWorkouts({ uid })`
   - `deleteWorkout()` → checks `source` field: if "hevy", show popup; otherwise calls `this.dataProvider.deleteWorkout(id)`
   - Cache logic stays (view-layer optimization, keyed by `getUserId()`)

4. Refactor `WorkoutLogger`:
   - Remove Firestore imports
   - Constructor takes `DataProvider` and `NavigationManager`
   - `logWorkout()` → calls `this.dataProvider.saveWorkout()` (sets `source: "paste"`)
   - `checkForDuplicateWorkout()` → calls `this.dataProvider.hasDuplicate()`

5. Refactor `NavigationManager`:
   - Remove dynamic `import('../firebase-init.js')` for uid
   - Receive uid getter function via constructor (e.g., `() => dataProvider.getUserId()`)
   - This preserves lazy evaluation — uid resolves when called, not at construction time

6. Update `main.js` wiring:
   ```
   const dataProvider = new FirestoreProvider();
   const renderer = new WorkoutRenderer(dataProvider);
   const navigationManager = new NavigationManager(renderer, () => dataProvider.getUserId());
   const logger = new WorkoutLogger(dataProvider, navigationManager);
   ```

7. Add `source` field:
   - Update `js/domain/interfaces.js` Workout typedef to include `source`
   - Update parser to set `source: "paste"` on output
   - Existing Firestore data: no migration needed, `undefined` treated as paste

**Verification**: App behaves identically. Same reads, writes, rendering, caching, public sharing. The only data change is parser now sets `source: "paste"` on new workouts.

### Phase 0 Design Decisions
- **Public sharing flow**: `getWorkouts({ uid })` accepts optional uid. FirestoreProvider uses it to query another user's collection.
- **SharingManager**: Retains direct Firestore coupling. Sharing reads from Firestore in both input methods.
- **Options object**: `getWorkouts({ uid, page })` avoids positional parameter ambiguity.
- **Uid getter**: NavigationManager receives `() => dataProvider.getUserId()` to preserve lazy auth resolution.

### Phase 1: Hevy API Sync Feature

1. Create `js/data/hevy-adapter.js` — pure mapping functions:
   - `hevyWorkoutToDomain(hevyWorkout)` → domain Workout (with `source: "hevy"`)
   - `hevySetToDomain(hevySet)` → domain Set
   - `splitExerciseTitle(title)` → `{ name, details }`
   - `kgToLbs(kg)` → `Math.round(kg * 2.20462)` (whole number)
   - `formatHevyDate(isoString)` → formatted string matching parser output
   - `formatDuration(seconds)` → "M:SS" string (reuse renderer's `formatTotalTime` logic)
   - Bodyweight: `weight_kg` null → `load: undefined`. `weight_kg` 0 → `load: undefined` (verified: Hevy uses both null and 0 for bodyweight/unloaded sets)
   - Set types: `warmup` → `isWarmup: true`; all others → `isWarmup: false`

2. Create `js/hevy-sync.js` — standalone sync module (NOT a DataProvider):
   - API key management: save/read key to Firestore `users/{uid}/settings/hevy`
   - Sync workflow: calls Hevy API directly via `fetch()` → maps via adapter → writes to Firestore
   - Uses `GET /v1/workouts/events?since=DATE` for date-filtered sync
   - Writes to Firestore using `writeBatch()` (up to 500 ops per batch) for efficiency
   - Dedup logic before writing (see Dedup Strategy below)
   - Progress counter: "Fetched 30 of 500 workouts..."
   - Clears browser cache after sync completes
   - Sync guard: disables sync button during active sync to prevent double-click race condition
   - Success toast on completion
   - Error handling (401 → clear key + explanatory message, rate limit → backoff + retry)

3. Update `index.html` input page:
   - Add tab navigation inside card header: "Paste Log" | "Sync with Hevy"
   - Paste tab: existing textarea + Log Workout button (unchanged)
   - Hevy tab (no key stored): plaintext API key input field + Save button
   - Hevy tab (key stored): days input (default 7) + "Sync Now" button + last synced timestamp
   - Below tab content, separated by divider: View History + Share buttons (shared)

4. Update `js/workout-logger.js`:
   - Clear browser cache after successful paste-log (new behavior, Phase 1 not Phase 0)

5. Update Firestore security rules:
   - Add `users/{userId}/settings/{doc}` — owner-only read/write

### Dedup Strategy
On sync, for each incoming Hevy workout:
1. Match candidates: query Firestore for workouts with same `date` (formatted string) AND `routineName`
2. If no match: write new workout
3. If match found, compare:
   - Working set count (sets where `isWarmup === false`)
   - Total volume: `sum(load × reps)` for working sets, with ±2% tolerance to absorb rounding
4. If set count matches AND volume within tolerance → identical, skip silently
5. If different → prompt user: "A workout for [routine] on [date] already exists with different data. Keep existing or replace with Hevy data?"

### Phase 2: Pagination
- "Load more" button on history page fetches next page from Firestore
- `getWorkouts({ page })` supported by FirestoreProvider using Firestore query cursors
- Cache per-page in localStorage

## Files Changed (Phase 0)
- `js/data/data-provider.js` — NEW
- `js/data/firestore-provider.js` — NEW (code extracted from renderer + logger)
- `js/domain/interfaces.js` — MODIFIED (add `source` to Workout typedef)
- `js/workout-renderer.js` — MODIFIED (remove Firestore imports, accept DataProvider, source-aware delete)
- `js/workout-logger.js` — MODIFIED (remove Firestore imports, accept DataProvider, set source: "paste")
- `js/workout-parser.js` — MODIFIED (set source: "paste" on output)
- `js/navigation.js` — MODIFIED (remove firebase import, accept uid getter)
- `js/main.js` — MODIFIED (wire DataProvider)

## Files Added (Phase 1)
- `js/data/hevy-adapter.js` — NEW
- `js/hevy-sync.js` — NEW (sync module)
- `index.html` — MODIFIED (add input tabs)
- `firestore.rules` — MODIFIED (add settings doc rules)

## Decisions (all signed off)

### Data & Units
- Units: lbs only, rounded to whole numbers
- Exercise names: adapter splits Hevy title → name + details to match parser output
- Set types: `failure` and `dropset` mapped to regular working sets (known limitation)
- Source tracking: `source` field added to domain model ("paste", "hevy", or undefined for legacy)

### Sync Behavior
- Manual sync only — user clicks "Sync" button, no auto-fetch
- Sync fetches last X days (user input, default 7) using events endpoint with date filter
- Save in batches via `writeBatch()` for efficiency
- Clear browser cache after sync and after paste-log
- Progress counter: "Fetched 30 of 500 workouts..."
- On completion: success toast, user manually navigates to history
- Sync guard: button disabled during active sync (prevents double-click)

### Duplicate Handling
- Match on date + routineName
- Compare working set count + total volume (±2% tolerance for rounding)
- Identical: skip silently
- Different: prompt user to keep existing or replace

### Delete Behavior
- Delete button visible in both input modes
- `source: undefined` or `"paste"`: delete directly from Firestore
- `source: "hevy"`: popup: "This workout must be deleted in the Hevy app, then re-synced here."

### API Key
- Stored in Firestore at `users/{uid}/settings/hevy`, owner-only security rules
- Sent from browser to Hevy API via `api-key` header (CORS allows it, acceptable for personal app)
- Hevy Pro required
- Plaintext input field, no instructions
- On 401: clear stored key, show explanatory message + re-enter prompt
- Previously synced data remains accessible regardless of key status

### Tab UX
- Hevy tab always visible
- Hevy tab shows either: API key input (no key stored) or sync controls (key stored)
- Default tab: Hevy tab if API key stored, Paste tab otherwise
- Tabs inside card header (Bootstrap card-header-tabs)
- Tab-specific buttons inside tab content; shared buttons below with divider
- "Last synced" timestamp on Hevy tab only

### CORS
- Direct browser `fetch()` to `api.hevyapp.com` — verified, no proxy needed
- Hevy allows `*` origins and `api-key` header

### Sharing
- Works via Firestore — both input methods write to same path
- Public viewers read from Firestore (identical to current flow)

## Error Handling (Phase 1)
- Hevy API 401 → clear stored key, show "Your Hevy API key is no longer valid" + re-enter prompt
- Hevy API unreachable → "Could not reach Hevy. Check your connection and try again."
- Rate limit (100 req/min) → backoff + retry, progress counter continues
- Partial sync failure → data saved so far is kept. User can re-sync. Dedup prevents duplicates.
- Sync guard prevents concurrent syncs (button disabled during active sync)

## Known Limitations
- Hevy set types `failure` and `dropset` metadata lost (mapped to isWarmup: false). Accepted for MVP.
- Public link data freshness depends on when owner last synced.
- `details` field may differ between paste ("" or user-typed) and Hevy ("Barbell", "Dumbbell"). Cross-routine matching uses `name` only, so this doesn't break functionality but may look inconsistent if details are displayed.
