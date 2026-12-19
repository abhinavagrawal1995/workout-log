# Data Flow Analysis

> This document visualizes how data moves through the system — from external inputs
> through transformations to outputs and side effects. For the system design overview,
> see [design.md](design.md). For formal properties, see [cross-cutting.md](cross-cutting.md).
> For behavioral requirements, see [behavior.md](behavior.md).

## Overview

Across the 17 components analyzed, no security-relevant taint flows and no application data flows were recorded, meaning the analysis found no traced paths carrying untrusted input into sensitive operations and no config, state, or API values propagating between components — data entry and exit points are therefore effectively self-contained rather than chained, and the absence of recorded flows may reflect either genuine isolation or limited reachability from the analyzed entry points. Object lifetime is dominated by locality: 33 of the 47 tracked objects stay confined to their defining scope, transform in place, and are discarded there, while the remaining 14 escape to global reach and represent the system's principal exposure surface, since anything reachable globally can be observed or mutated outside the scope that created it. Only 2 alias relationships exist, so shared references are rare and mutation through an unexpected second name is unlikely to be a source of surprise. Safety guarantees rest mainly on 8 parameter constraints validating function inputs at the boundary, which combined with the high confinement ratio gives a defensive posture based on input filtering plus scope containment rather than on flow-level sanitization. The practical review priority is the 14 escaping objects: confirm each needs global reach and that its mutation points are guarded, since the flow analysis provides no coverage evidence there.

## Cross-Component Data Flow

> This section focuses on how data moves between components — shared references,
> data passed through calls, and singleton objects that multiple components depend on.
> For the full component interaction map (including import relationships), see [design.md](design.md#component-interaction-map).

### Data Flow Between Components

*No cross-component data sharing detected. Components appear to communicate only through imports.*

### Shared References

> When two variables in different components are "aliased", they point to the exact same
> object in memory. Changing one changes the other. This is important for understanding
> side effects that cross component boundaries.

| Variable 1 | Variable 2 | Confidence |
|------------|------------|------------|
| `js/domain/interfaces#DomainUtils.groupWorkoutsByRoutine::routineGroups` | `obj_4[*]` | 100% |
| `js/workout-renderer#WorkoutRenderer.#groupExercisesByName::exercises` | `obj_37[*]` | 100% |

### Singleton Data Points

> These variables always resolve to exactly one object instance. Multiple components
> may depend on the same singleton, making it a critical shared data point.

- `js/auth#AuthManager.initAuthStateListener::urlParams` → urlParams (in js/auth#AuthManager.initAuthStateListener)
- `js/domain/interfaces#DomainUtils.groupWorkoutsByRoutine::routineGroups` → obj_4
- `js/exercise-analytics#findPREntries::prEntries` → obj_5
- `js/exercise-analytics#findPREntries::values` → values (in js/exercise-analytics#findPREntries)
- `js/main#App.init::dataProvider` → workoutRenderer (in obj_7)
- `js/main#App.init::cacheManager` → workoutRenderer (in obj_8)
- `js/main#App.init::workoutRenderer` → workoutRenderer (in js/main#App.init)
- `js/main#App.init::navigationManager` → navigationManager (in js/main#App.init)
- `js/main#App.init::authManager` → authManager (in js/main#App.init)
- `js/main#App.init::sharingManager` → sharingManager (in js/main#App.init)
- `js/main#App.init::workoutLogger` → workoutLogger (in js/main#App.init)
- `js/navigation#NavigationManager.showPage::urlParams` → urlParams (in js/navigation#NavigationManager.showPage)
- `js/navigation#NavigationManager.setupPublicView::publicUrlParams` → publicUrlParams (in js/navigation#NavigationManager.setupPublicView)
- `js/navigation#NavigationManager.addCacheControls::onclick` → onclick (in js/navigation#NavigationManager.addCacheControls)
- `js/navigation#NavigationManager.addCacheControls::url` → url (in js/navigation#NavigationManager.addCacheControls)
- `js/sharing#SharingManager.setupEventListeners::onclick` → onclick (in js/sharing#SharingManager.setupEventListeners)
- `js/tests#parseLogText::workout` → obj_21
- `js/workout-parser#WorkoutParser.parseLogText::workout` → obj_27
- `js/workout-renderer#WorkoutRenderer.renderWorkoutTabs::_ts` → _ts (in js/workout-renderer#WorkoutRenderer.renderWorkoutTabs)
- `js/workout-renderer#WorkoutRenderer.createTab::onclick` → onclick (in js/workout-renderer#WorkoutRenderer.createTab)
- `js/workout-renderer#WorkoutRenderer.createTabContent::exerciseNames` → exerciseNames (in js/workout-renderer#WorkoutRenderer.createTabContent)
- `js/workout-renderer#WorkoutRenderer.createTabContent::crossExercises` → innerHTML (in obj_36)
- `js/workout-renderer#WorkoutRenderer.#groupExercisesByName::exercises` → Object.values(exercises).forEach((entries) => { en…
- `js/workout-renderer#WorkoutRenderer.showCacheStatus::urlParams` → urlParams (in js/workout-renderer#WorkoutRenderer.showCacheStatus)
- `tools/backup#request::parsed` → mod (in tools/backup#request)
- `tools/backup#parseFirestoreFields::result` → obj_40
- `tools/backup#listDocuments::allDocs` → obj_41
- `tools/backup#exportData::backup` → obj_42
- `tools/backup#main::timestamp` → timestamp (in tools/backup#main)
- `tools/import#httpRequest::options` → options (in tools/import#httpRequest)
- `tools/import#importData::fields` → fields (in tools/import#importData)
- `obj_4[*]` → obj_4
- `obj_37[*]` → Object.values(exercises).forEach((entries) => { en…


## Object Lifecycle

### Confined Objects

> An object is "confined" when it never leaves the function that created it — no other
> code can see or modify it. This is good: confined objects are safe from unexpected
> side effects and can be optimized aggressively by the runtime.

| Object | Created By | Allocated In |
|--------|-----------|-------------|
| onclick (in js/auth#AuthManager.setupEventListeners) | `if (this.loginBtn) this.loginBtn.onclick = () => this.login();` | `js/auth#AuthManager.setupEventListeners` |
| onclick (in js/auth#AuthManager.setupEventListeners) | `if (this.signupBtn) this.signupBtn.onclick = () => this.signup();` | `js/auth#AuthManager.setupEventListeners` |
| onclick (in js/auth#AuthManager.setupEventListeners) | `if (logoutBtn) logoutBtn.onclick = () => this.logout();` | `js/auth#AuthManager.setupEventListeners` |
| urlParams (in js/auth#AuthManager.initAuthStateListener) | `onAuthStateChanged(auth, (user) => { const urlParams = new URLSearchParams(windo…` | `js/auth#AuthManager.initAuthStateListener` |
| values (in js/exercise-analytics#findPREntries) | `const values = new Map();` | `js/exercise-analytics#findPREntries` |
| workoutRenderer (in js/main#App.init) | `this.workoutRenderer = new WorkoutRenderer(dataProvider, cacheManager);` | `js/main#App.init` |
| navigationManager (in js/main#App.init) | `this.navigationManager = new NavigationManager(this.workoutRenderer, () => dataP…` | `js/main#App.init` |
| authManager (in js/main#App.init) | `this.authManager = new AuthManager();` | `js/main#App.init` |
| sharingManager (in js/main#App.init) | `this.sharingManager = new SharingManager(dataProvider);` | `js/main#App.init` |
| workoutLogger (in js/main#App.init) | `this.workoutLogger = new WorkoutLogger(dataProvider, this.navigationManager, cac…` | `js/main#App.init` |
| onclick (in js/navigation#NavigationManager.setupEventListeners) | `if (viewHistoryBtn) viewHistoryBtn.onclick = () => this.showPage('output-page');` | `js/navigation#NavigationManager.setupEventListeners` |
| onclick (in js/navigation#NavigationManager.setupEventListeners) | `if (backBtn) backBtn.onclick = () => this.showPage('input-page');` | `js/navigation#NavigationManager.setupEventListeners` |
| urlParams (in js/navigation#NavigationManager.showPage) | `const urlParams = new URLSearchParams(window.location.search);` | `js/navigation#NavigationManager.showPage` |
| publicUrlParams (in js/navigation#NavigationManager.setupPublicView) | `const publicUrlParams = new URLSearchParams(window.location.search);` | `js/navigation#NavigationManager.setupPublicView` |
| onclick (in js/navigation#NavigationManager.addCacheControls) | `document.getElementById('clear-cache-btn').onclick = () => { this.cacheManager.c…` | `js/navigation#NavigationManager.addCacheControls` |
| url (in js/navigation#NavigationManager.addCacheControls) | `document.getElementById('refresh-data-btn').onclick = () => { // Add dev=true to…` | `js/navigation#NavigationManager.addCacheControls` |
| onclick (in js/sharing#SharingManager.setupEventListeners) | `if (shareBtn) shareBtn.onclick = () => this.generateShareableLink();` | `js/sharing#SharingManager.setupEventListeners` |
| _ts (in js/workout-renderer#WorkoutRenderer.renderWorkoutTabs) | `if (w._ts === undefined) w._ts = new Date(w.date).getTime() || 0;` | `js/workout-renderer#WorkoutRenderer.renderWorkoutTabs` |
| onclick (in js/workout-renderer#WorkoutRenderer.createTab) | `button.onclick = () => this.activateTab(button, content);` | `js/workout-renderer#WorkoutRenderer.createTab` |
| exerciseNames (in js/workout-renderer#WorkoutRenderer.createTabContent) | `const exerciseNames = new Set();` | `js/workout-renderer#WorkoutRenderer.createTabContent` |
| urlParams (in js/workout-renderer#WorkoutRenderer.showCacheStatus) | `const urlParams = new URLSearchParams(window.location.search);` | `js/workout-renderer#WorkoutRenderer.showCacheStatus` |
| mod (in tools/backup#request) | `return new Promise((resolve, reject) => { const mod = useHttp ? http : https; co…` | `tools/backup#request` |
| timestamp (in tools/backup#main) | `const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);` | `tools/backup#main` |
| fields (in tools/import#firestoreValue) | `if (typeof val === 'object') { const fields = {}; for (const [k, v] of Object.en…` | `tools/import#firestoreValue` |
| fields (in tools/import#firestoreValue) | `const fields = {};` | `tools/import#firestoreValue` |
| options (in tools/import#httpRequest) | `return new Promise((resolve, reject) => { const options = { hostname: EMULATOR_H…` | `tools/import#httpRequest` |
| fields (in tools/import#importData) | `const fields = {};` | `tools/import#importData` |
| source (in tools/migrate-firestore#run) | `if (!fields.source) { fields.source = { stringValue: "paste" }; changed = true; …` | `tools/migrate-firestore#run` |
| source (in tools/migrate-firestore#run) | `fields.source = { stringValue: "paste" };` | `tools/migrate-firestore#run` |
| exFields (in tools/migrate-firestore#run) | `if (fields.exercises && fields.exercises.arrayValue) { for (const ex of fields.e…` | `tools/migrate-firestore#run` |
| sf (in tools/migrate-firestore#run) | `if (exFields.sets && exFields.sets.arrayValue) { for (const set of exFields.sets…` | `tools/migrate-firestore#run` |
| isWarmup (in tools/migrate-firestore#run) | `if (sf.isWarmup !== undefined && sf.setType === undefined) { const isWarmup = sf…` | `tools/migrate-firestore#run` |
| setType (in tools/migrate-firestore#run) | `sf.setType = { stringValue: isWarmup ? "warmup" : "normal" };` | `tools/migrate-firestore#run` |

### Escaped Objects

> An object "escapes" when it becomes accessible outside the function that created it —
> for example, by being stored in a module-level variable, returned to a caller, or passed
> to a callback. Escaped objects need careful lifecycle management because multiple parts
> of the codebase may read or mutate them.

| Object | Created By | Escape Reason |
|--------|-----------|--------------|
| workoutRenderer (in obj_7) | `this.workoutRenderer = new WorkoutRenderer(dataProvider, cacheManager);` | Passed to unknown function WorkoutRenderer |
| workoutRenderer (in obj_8) | `this.workoutRenderer = new WorkoutRenderer(dataProvider, cacheManager);` | Passed to unknown function WorkoutRenderer |
| if (currentExercise) workout.exercises.push(curren… | `if (currentExercise) workout.exercises.push(currentExercise);` | Passed to unknown function if |
| if (currentExercise) workout.exercises.push(curren… | `if (currentExercise) workout.exercises.push(currentExercise);` | Passed to unknown function if |
| if (currentExercise) workout.exercises.push(curren… | `if (currentExercise) workout.exercises.push(currentExercise);` | Passed to unknown function if |
| currentExercise.sets.push(set); | `currentExercise.sets.push(set);` | Passed to unknown function push |
| currentExercise.sets.push(set); | `currentExercise.sets.push(set);` | Passed to unknown function push |
| if (currentExercise) workout.exercises.push(curren… | `if (currentExercise) workout.exercises.push(currentExercise);` | Passed to unknown function if |
| if (currentExercise) workout.exercises.push(curren… | `if (currentExercise) workout.exercises.push(currentExercise);` | Passed to unknown function if |
| if (currentExercise) workout.exercises.push(curren… | `if (currentExercise) workout.exercises.push(currentExercise);` | Passed to unknown function if |
| currentExercise.sets.push(set); | `currentExercise.sets.push(set);` | Passed to unknown function push |
| currentExercise.sets.push(set); | `currentExercise.sets.push(set);` | Passed to unknown function push |
| innerHTML (in obj_36) | `content.innerHTML = generateExerciseTablesHTML(currentExercises, crossExercises,…` | Passed to unknown function generateExerciseTablesHTML |
| Object.values(exercises).forEach((entries) => { en… | `Object.values(exercises).forEach((entries) => { entries.sort((a, b) => (b._ts ||…` | Passed to unknown function values |

### Ownership & Sharing

> Each variable has an ownership level: "Exclusive" means only one function accesses it,
> "Shared" means multiple functions read or write it. The "Accessed By" column lists the
> specific functions that touch the variable. See
> [cross-cutting.md](cross-cutting.md#shared-state-permissions) for the full ownership model.

| Variable | Ownership | Accessed By |
|----------|-----------|------------|
| `AUTH_ERRORS` | Exclusive | `AuthManager.showError` |
| `onAuthStateChanged` | Exclusive | `AuthManager.initAuthStateListener` |
| `URLSearchParams` | Shared (5 functions) | `AuthManager.initAuthStateListener`, `CacheManager.isDevMode`, `NavigationManager.showPage`, `NavigationManager.setupPublicView`, `WorkoutRenderer.showCacheStatus` |
| `cached` | Shared (3 functions) | `CacheManager.hasValidCache`, `CacheManager.getCachedData`, `CacheManager.getCacheInfo` |
| `JSON` | Shared (9 functions) | `CacheManager.hasValidCache`, `CacheManager.getCachedData`, `CacheManager.setCachedData`, `CacheManager.getCacheInfo`, `request`, `main`, `httpRequest`, `importData`, `run` |
| `Date` | Shared (8 functions) | `CacheManager.hasValidCache`, `CacheManager.setCachedData`, `CacheManager.getCacheInfo`, `FirestoreProvider.createShareLink`, `WorkoutRenderer.renderWorkoutTabs`, `WorkoutRenderer.createTabButton`, `exportData`, `main` |
| `Math` | Shared (6 functions) | `CacheManager.getCacheInfo`, `calculateMaxSets`, `getTrendHtml`, `formatTotalTime`, `WorkoutRenderer.renderWorkoutTabs`, `WorkoutRenderer.createTabButton` |
| `Error` | Shared (8 functions) | `FirestoreProvider.deleteWorkout`, `FirestoreProvider.saveWorkout`, `FirestoreProvider.createShareLink`, `SharingManager.generateShareableLink`, `parseLogText`, `WorkoutParser.parseLogText`, `request`, `httpRequest` |
| `Set` | Shared (2 functions) | `findPREntries`, `WorkoutRenderer.createTabContent` |
| `Map` | Exclusive | `findPREntries` |
| `EMPTY_CELL` | Shared (2 functions) | `renderWarmupCell`, `renderWorkingCell` |
| `FirestoreProvider` | Exclusive | `App.init` |
| `cacheManager` | Shared (4 functions) | `App.init`, `NavigationManager.constructor`, `WorkoutLogger.constructor`, `WorkoutRenderer.constructor` |
| `CacheManager` | Exclusive | `App.init` |
| `WorkoutRenderer` | Exclusive | `App.init` |
| `NavigationManager` | Exclusive | `App.init` |
| `AuthManager` | Exclusive | `App.init` |
| `SharingManager` | Exclusive | `App.init` |
| `WorkoutLogger` | Exclusive | `App.init` |
| `cacheControls` | Exclusive | `NavigationManager.addCacheControls` |
| `URL` | Shared (2 functions) | `NavigationManager.addCacheControls`, `request` |
| `Boolean` | Shared (2 functions) | `parseLogText`, `WorkoutParser.parseLogText` |
| `state` | Shared (2 functions) | `parseLogText`, `WorkoutParser.parseLogText` |
| `ESCAPE_RE` | Exclusive | `escapeHtml` |
| `ESCAPE_MAP` | Exclusive | `escapeHtml` |
| `Array` | Shared (3 functions) | `validateWorkout`, `WorkoutLogger.#validateWorkout`, `firestoreValue` |
| `WorkoutParser` | Exclusive | `WorkoutLogger.logWorkout` |
| `cachedWorkouts` | Exclusive | `WorkoutRenderer.renderHistoryForUser` |
| `DomainUtils` | Exclusive | `WorkoutRenderer.renderWorkoutTabs` |
| `Object` | Shared (6 functions) | `WorkoutRenderer.renderWorkoutTabs`, `WorkoutRenderer.#groupExercisesByName`, `parseFirestoreFields`, `main`, `firestoreValue`, `importData` |
| `MS_PER_DAY` | Exclusive | `WorkoutRenderer.createTabButton` |
| `cacheInfo` | Exclusive | `WorkoutRenderer.showCacheStatus` |
| `fromCache` | Exclusive | `WorkoutRenderer.showCacheStatus` |
| `Promise` | Shared (2 functions) | `request`, `httpRequest` |
| `EMULATOR_HOST` | Shared (2 functions) | `listDocuments`, `httpRequest` |
| `PROJECT_ID` | Shared (3 functions) | `exportData`, `clearEmulator`, `importData` |
| `Number` | Exclusive | `firestoreValue` |
| `String` | Exclusive | `firestoreValue` |
| `EMULATOR_PORT` | Exclusive | `httpRequest` |
| `BASE` | Exclusive | `run` |


## Data Transformation Chains

### Parameter Constraints

> Validation rules enforced on function inputs. **Confidence** reflects how certain the
> static analysis is about each constraint — values above 80% indicate strong evidence
> from multiple code paths; lower values suggest the constraint was observed in some
> paths but not all.

| Function | Parameter | Constraint | Confidence |
|----------|-----------|------------|------------|
| `js/exercise-analytics#getTrendHtml` | `history` | history <= 1 | 60% |
| `js/exercise-strategies#formatTotalTime` | `totalSeconds` | totalSeconds >= 0 && totalSeconds <= 0 | 70% |
| `js/exercise-strategies#renderWarmupCell` | `set` | set && set | 60% |
| `js/exercise-strategies#renderWorkingCell` | `set` | set && set | 60% |
| `js/exercise-strategies#getExerciseStrategy` | `history` | history >= 0 && history <= 0 | 70% |
| `js/tests#getExerciseStrategy` | `history` | history >= 0 && history <= 0 | 70% |
| `js/workout-renderer#WorkoutRenderer.createTabButton` | `workouts` | workouts >= 1 | 60% |
| `tools/import#importData` | `targetUid` | targetUid || uid | 60% |

### Frame Conditions (Preserved Data)

What each function guarantees it does NOT modify:

| Function | Preserved Variable | Condition |
|----------|--------------------|-----------|
| `js/auth#AuthManager.setLoading` | `loading` | loading is not modified |
| `js/cache-manager#CacheManager.getCacheKey` | `uid` | uid is not modified |
| `js/cache-manager#CacheManager.hasValidCache` | `uid` | uid is not modified |
| `js/cache-manager#CacheManager.getCachedData` | `uid` | uid is not modified |
| `js/cache-manager#CacheManager.setCachedData` | `uid` | uid is not modified |
| `js/cache-manager#CacheManager.setCachedData` | `workouts` | workouts is not modified |
| `js/cache-manager#CacheManager.clearCache` | `uid` | uid is not modified |
| `js/cache-manager#CacheManager.getCacheInfo` | `uid` | uid is not modified |
| `js/data/firestore-provider#FirestoreProvider.deleteWorkout` | `workoutId` | workoutId is not modified |
| `js/data/firestore-provider#FirestoreProvider.saveWorkout` | `workout` | workout is not modified |
| `js/data/firestore-provider#FirestoreProvider.hasDuplicate` | `date` | date is not modified |
| `js/data/firestore-provider#FirestoreProvider.hasDuplicate` | `routineName` | routineName is not modified |
| `js/exercise-analytics#calculateMaxSets` | `history` | history is not modified |
| `js/exercise-analytics#findPREntries` | `allHistory` | allHistory is not modified |
| `js/exercise-strategies#formatTotalTime` | `totalSeconds` | totalSeconds is not modified |
| `js/exercise-strategies#formatAggregate` | `total` | total is not modified |
| `js/navigation#NavigationManager.constructor` | `workoutRenderer` | workoutRenderer is not modified |
| `js/navigation#NavigationManager.constructor` | `getUid` | getUid is not modified |
| `js/navigation#NavigationManager.constructor` | `cacheManager` | cacheManager is not modified |
| `js/navigation#NavigationManager.showPage` | `pageId` | pageId is not modified |
| `js/navigation#NavigationManager.addCacheControls` | `uid` | uid is not modified |
| `js/sharing#SharingManager.constructor` | `dataProvider` | dataProvider is not modified |
| `js/tests#assert` | `condition` | condition is not modified |
| `js/tests#assert` | `msg` | msg is not modified |
| `js/tests#section` | `name` | name is not modified |
| `js/workout-logger#WorkoutLogger.constructor` | `dataProvider` | dataProvider is not modified |
| `js/workout-logger#WorkoutLogger.constructor` | `navigationManager` | navigationManager is not modified |
| `js/workout-logger#WorkoutLogger.constructor` | `cacheManager` | cacheManager is not modified |
| `js/workout-logger#WorkoutLogger.setLoading` | `loading` | loading is not modified |
| `js/workout-logger#WorkoutLogger.showSuccess` | `message` | message is not modified |
| | | *…and 31 more — see component files for the complete list* |

### Value Ranges

Numeric bounds inferred from program analysis:

| Function | Variable | Range |
|----------|----------|-------|
| `js/cache-manager#CacheManager.constructor` | `CACHE_DURATION` | [24, 24] |
| `js/exercise-analytics#calculateMaxSets` | `maxWarmup` | [0, 0] |
| `js/exercise-analytics#calculateMaxSets` | `maxWorking` | [0, 0] |
| `js/exercise-analytics#calculateMaxSets` | `working` | [0, 0] |
| `js/exercise-strategies#parseDurationToSeconds` | `total` | [0, 0] |
| `js/exercise-strategies#headerCells` | `i` | [1, 1] |

