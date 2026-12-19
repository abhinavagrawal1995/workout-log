# Cross-Cutting Reference

> System-wide analysis results spanning multiple components.
> See [design.md](design.md) for architecture, [behavior.md](behavior.md) for requirements,
> [components/](components/) for per-component detail.

## Concurrency Analysis

### Data Race Freedom

No data races detected in the analyzed codebase.

### Shared State Permissions

| Variable | Ownership | Accessed By |
|----------|-----------|------------|
| `AUTH_ERRORS` | Shared read-only (2 readers) | `AuthManager.showError` |
| `onAuthStateChanged` | Shared read-only (2 readers) | `AuthManager.initAuthStateListener` |
| `URLSearchParams` | Shared read-only (2 readers) | `AuthManager.initAuthStateListener`, `CacheManager.isDevMode`, `NavigationManager.showPage`, `NavigationManager.setupPublicView`, `WorkoutRenderer.showCacheStatus` |
| `cached` | Shared read-only (2 readers) | `CacheManager.hasValidCache`, `CacheManager.getCachedData`, `CacheManager.getCacheInfo` |
| `EMPTY_CELL` | Shared read-only (2 readers) | `renderWarmupCell`, `renderWorkingCell` |
| `FirestoreProvider` | Shared read-only (2 readers) | `App.init` |
| `cacheManager` | Shared read-only (2 readers) | `App.init`, `NavigationManager.constructor`, `WorkoutLogger.constructor`, `WorkoutRenderer.constructor` |
| `CacheManager` | Shared read-only (2 readers) | `App.init` |
| `WorkoutRenderer` | Shared read-only (2 readers) | `App.init` |
| `NavigationManager` | Shared read-only (2 readers) | `App.init` |
| `AuthManager` | Shared read-only (2 readers) | `App.init` |
| `SharingManager` | Shared read-only (2 readers) | `App.init` |
| `WorkoutLogger` | Shared read-only (2 readers) | `App.init` |
| `cacheControls` | Shared read-only (2 readers) | `NavigationManager.addCacheControls` |
| `URL` | Shared read-only (2 readers) | `NavigationManager.addCacheControls`, `request` |
| `state` | Shared read-only (2 readers) | `parseLogText`, `WorkoutParser.parseLogText` |
| `ESCAPE_RE` | Shared read-only (2 readers) | `escapeHtml` |
| `ESCAPE_MAP` | Shared read-only (2 readers) | `escapeHtml` |
| `WorkoutParser` | Shared read-only (2 readers) | `WorkoutLogger.logWorkout` |
| `cachedWorkouts` | Shared read-only (2 readers) | `WorkoutRenderer.renderHistoryForUser` |
| `DomainUtils` | Shared read-only (2 readers) | `WorkoutRenderer.renderWorkoutTabs` |
| `MS_PER_DAY` | Shared read-only (2 readers) | `WorkoutRenderer.createTabButton` |
| `cacheInfo` | Shared read-only (2 readers) | `WorkoutRenderer.showCacheStatus` |
| `fromCache` | Shared read-only (2 readers) | `WorkoutRenderer.showCacheStatus` |
| `EMULATOR_HOST` | Shared read-only (2 readers) | `listDocuments`, `httpRequest` |
| `PROJECT_ID` | Shared read-only (2 readers) | `exportData`, `clearEmulator`, `importData` |
| `EMULATOR_PORT` | Shared read-only (2 readers) | `httpRequest` |
| `BASE` | Shared read-only (2 readers) | `run` |

## Separation Logic Summary

Bi-abduction analysis inferred **227** preconditions, **34** postconditions, and verified **61** frame conditions.

Individual pre/postconditions are documented in each component file. Frame conditions appear as `Mutated: no` annotations on parameters.

### Aggregate Correctness Properties

| Category | Count |
|----------|-------|
| Invariant | 131 |
| Structural | 76 |
| Correctness | 10 |
| Safety | 225 |
| Liveness | 28 |
| **Total** | **470** |

## Shared References (Aliases)

When two variables point to the same object, changing one changes the other. Critical for understanding cross-component side effects.

| Variable 1 | Variable 2 | Confidence |
|------------|------------|------------|
| `js/domain/interfaces#DomainUtils.groupWorkoutsByRoutine::routineGroups` | `obj_4[*]` | 100% |
| `js/workout-renderer#WorkoutRenderer.#groupExercisesByName::exercises` | `obj_37[*]` | 100% |

## Object Confinement

| Category | Count | Percentage |
|----------|-------|------------|
| Confined (never escapes) | 33 | 70% |
| Escaping (globally reachable) | 14 | 30% |

### Notable Escaping Objects

| Object | Reason |
|--------|--------|
| `obj_7` | Passed to unknown function WorkoutRenderer |
| `obj_8` | Passed to unknown function WorkoutRenderer |
| `obj_22` | Passed to unknown function if |
| `obj_23` | Passed to unknown function if |
| `obj_24` | Passed to unknown function if |
| `obj_25` | Passed to unknown function push |
| `obj_26` | Passed to unknown function push |
| `obj_28` | Passed to unknown function if |
| `obj_29` | Passed to unknown function if |
| `obj_30` | Passed to unknown function if |
| `obj_31` | Passed to unknown function push |
| `obj_32` | Passed to unknown function push |
| `obj_36` | Passed to unknown function generateExerciseTablesHTML |
| `obj_37` | Passed to unknown function values |

## Parameter Constraints

Validation rules on function inputs discovered by static analysis.

| Function | Parameter | Constraint | Confidence |
|----------|-----------|------------|------------|
| `js/auth#AuthManager.constructor` | `document` | document ≠ null | 90% |
| `js/auth#AuthManager.setupEventListeners` | `document` | document ≠ null | 90% |
| `js/auth#AuthManager.setupEventListeners` | `logoutBtn` | logoutBtn ≠ null | 90% |
| `js/auth#AuthManager.setupEventListeners` | `passwordField` | passwordField ≠ null | 90% |
| `js/auth#AuthManager.setupEventListeners` | `e` | e ≠ null | 90% |
| `js/auth#AuthManager.clearError` | `classList` | classList ≠ null | 90% |
| `js/auth#AuthManager.showError` | `err` | err ≠ null | 90% |
| `js/auth#AuthManager.showError` | `classList` | classList ≠ null | 90% |
| `js/auth#AuthManager.#validate` | `document` | document ≠ null | 90% |
| `js/auth#AuthManager.#validate` | `value` | value ≠ null | 90% |
| `js/auth#AuthManager.#validate` | `classList` | classList ≠ null | 90% |
| `js/auth#AuthManager.#validate` | `password` | password ≠ null | 90% |
| `js/auth#AuthManager.signup` | `creds` | creds ≠ null | 90% |
| `js/auth#AuthManager.login` | `creds` | creds ≠ null | 90% |
| `js/auth#AuthManager.initAuthStateListener` | `window` | window ≠ null | 90% |
| `js/auth#AuthManager.initAuthStateListener` | `urlParams` | urlParams ≠ null | 90% |
| `js/auth#AuthManager.initAuthStateListener` | `style` | style ≠ null | 90% |
| `js/cache-manager#CacheManager.isDevMode` | `window` | window ≠ null | 90% |
| `js/cache-manager#CacheManager.hasValidCache` | `localStorage` | localStorage ≠ null | 90% |
| `js/cache-manager#CacheManager.getCachedData` | `localStorage` | localStorage ≠ null | 90% |
| `js/cache-manager#CacheManager.setCachedData` | `localStorage` | localStorage ≠ null | 90% |
| `js/cache-manager#CacheManager.clearCache` | `localStorage` | localStorage ≠ null | 90% |
| `js/cache-manager#CacheManager.getCacheInfo` | `localStorage` | localStorage ≠ null | 90% |
| `js/cache-manager#CacheManager.getCacheInfo` | `data` | data ≠ null | 90% |
| `js/cache-manager#CacheManager.getCacheInfo` | `error` | error ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.getUserId` | `auth` | auth ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.isAuthenticated` | `auth` | auth ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.getWorkouts` | `snap` | snap ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.getWorkouts` | `d` | d ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.saveWorkout` | `ref` | ref ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.hasDuplicate` | `snap` | snap ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.hasDuplicate` | `d` | d ≠ null | 90% |
| `js/data/firestore-provider#FirestoreProvider.hasDuplicate` | `data` | data ≠ null | 90% |
| `js/domain/interfaces#DomainUtils.groupWorkoutsByRoutine` | `workouts` | workouts ≠ null | 90% |
| `js/domain/interfaces#DomainUtils.groupWorkoutsByRoutine` | `workout` | workout ≠ null | 90% |
| `js/exercise-analytics#calculateMaxSets` | `entry` | entry ≠ null | 90% |
| `js/exercise-analytics#calculateMaxSets` | `set` | set ≠ null | 90% |
| `js/exercise-analytics#findPREntries` | `strategy` | strategy ≠ null | 90% |
| `js/exercise-analytics#findPREntries` | `entry` | entry ≠ null | 90% |
| `js/exercise-analytics#findPREntries` | `history` | history ≠ null | 90% |
| `js/exercise-analytics#getTrendHtml` | `history` | history ≠ null | 90% |
| `js/exercise-analytics#getTrendHtml` | `strategy` | strategy ≠ null | 90% |
| `js/exercise-analytics#getTrendHtml` | `history` | history.length > 0 | 85% |
| `js/exercise-strategies#parseDurationToSeconds` | `duration` | duration ≠ null | 90% |
| `js/exercise-strategies#parseDurationToSeconds` | `str` | str ≠ null | 90% |
| `js/exercise-strategies#parseDurationToSeconds` | `colonMatch` | colonMatch.length > 0 | 85% |
| `js/exercise-strategies#parseDurationToSeconds` | `minMatch` | minMatch.length > 0 | 85% |
| `js/exercise-strategies#parseDurationToSeconds` | `secMatch` | secMatch.length > 0 | 85% |
| `js/exercise-strategies#parseDurationToSeconds` | `numMatch` | numMatch.length > 0 | 85% |
| `js/exercise-strategies#headerCells` | `maxSets` | maxSets ≠ null | 90% |
| | | *…177 more* | |

## Taint Analysis

No taint flows detected — no path exists where unvalidated external input reaches security-critical operations.
