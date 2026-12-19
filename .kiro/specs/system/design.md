# System Design

> For behavioral requirements, see [behavior.md](behavior.md).
> For per-component detail, see the [components/](components/) directory.
> For cross-component data flow, see [data-flow.md](data-flow.md).
> For cross-cutting analysis (concurrency, shared state, constraints), see [cross-cutting.md](cross-cutting.md).

## Overview

This is a browser-based workout tracking application written in plain JavaScript with no framework layer — 17 modules under a flat `js/` tree, exposing 94 functions and 10 data structures, with 470 correctness properties verified against them. Its job is to let a user authenticate, load and browse their workout history, compute per-exercise analytics such as maximum sets and personal records, and share results. Persistence is remote: `js/data/firestore-provider` is the sole gateway to Firestore, and everything upstream of it consumes workout data through that boundary rather than talking to the database directly. `js/domain/interfaces` sits underneath as the vocabulary layer — it is documentation-only in the sense that its JSDoc type contracts carry no runtime behavior, though it does ship domain utility helpers like grouping workouts by routine. When you modify data shapes, that file is where the contract lives even though nothing there executes to enforce it.

Architecturally this is a layered, module-per-concern design assembled by a single composition point. `js/main` wires the pieces together and owns startup; `js/auth` gates access; `js/navigation` drives view transitions; `js/sharing` handles export paths. Between the provider and the domain logic sits `js/cache-manager`, which maintains a localStorage-backed cache of workout data and owns the full lifecycle — key derivation, validity checks, reads, writes, invalidation, and introspection. The important design commitment there is that the cache is a best-effort optimization, not a source of truth: it degrades gracefully when storage is full or unavailable, so callers must remain correct when a read misses or a write silently fails. Do not introduce code paths that assume a cache hit or treat a write failure as fatal. Analytics live in `js/exercise-analytics`, which computes max sets, personal-record entries, and trend visualization HTML, and it collaborates with `js/exercise-strategies` to vary behavior by exercise type. The notable rule encoded there is that PR detection is deliberately excluded for time-based exercises, where a "record" isn't a meaningful concept.

Interaction flows in one direction: `js/main` initializes and hands control to auth and navigation, view code requests workout data, the cache manager answers from localStorage or falls through to the Firestore provider, and results are normalized into the domain shapes described by `js/domain/interfaces` before analytics or rendering touch them. The remaining modules — including `js/tests` and the seven others not enumerated here — fill in supporting utilities, view rendering, and the test surface. Before changing anything, note the two boundaries that the verified properties are built around: the strategy dispatch in exercise handling, where adding a new exercise type means extending strategies rather than branching inside analytics, and the cache/provider seam, where any new read path needs to work with and without the cache. Because the type layer is advisory rather than enforced at runtime, changes to data structures won't fail loudly at the boundary; the test suite and the property checks are what will catch you, so run them and extend them alongside the change.

## Architecture

```
┌──────────────────────────────────────────────────┐
│  Security                                        │
│  js/auth                                         │
├──────────────────────────────────────────────────┤
┌──────────────────────────────────────────────────┐
│  Infrastructure                                  │
│  js/cache-manager, js/tests, js/utils            │
├──────────────────────────────────────────────────┤
┌──────────────────────────────────────────────────┐
│  Data                                            │
│js/data/firestore-provider, tools/backup          │
│  tools/import, tools/migrate-firestore           │
├──────────────────────────────────────────────────┤
┌──────────────────────────────────────────────────┐
│  Core                                            │
│js/domain/interfaces, js/exercise-strategies      │
│  js/main, js/workout-logger, js/workout-parser   │
├──────────────────────────────────────────────────┤
┌──────────────────────────────────────────────────┐
│  Analysis                                        │
│  js/exercise-analytics                           │
├──────────────────────────────────────────────────┤
┌──────────────────────────────────────────────────┐
│  Interface                                       │
│  js/navigation, js/sharing, js/workout-renderer  │
└──────────────────────────────────────────────────┘
```


## Component Hierarchy

```
System
├── Security
│   └── js/auth
├── Infrastructure
│   ├── js/cache-manager
│   ├── js/tests
│   └── js/utils
├── Data
│   ├── js/data/firestore-provider
│   ├── tools/backup
│   ├── tools/import
│   └── tools/migrate-firestore
├── Core
│   ├── js/domain/interfaces
│   ├── js/exercise-strategies
│   ├── js/main
│   ├── js/workout-logger
│   └── js/workout-parser
├── Analysis
│   └── js/exercise-analytics
└── Interface
    ├── js/navigation
    ├── js/sharing
    └── js/workout-renderer
```


## Component Interaction Map

This diagram shows how components interact with each other:

```mermaid
graph LR
    C0[js/auth]
    C1[js/cache-manager]
    C2[js/data/firestore-provider]
    C3[js/domain/interfaces]
    C4[js/exercise-analytics]
    C5[js/exercise-strategies]
    C6[js/main]
    C7[js/navigation]
    C8[js/sharing]
    C9[js/tests]
    C10[js/utils]
    C11[js/workout-logger]
    C12[js/workout-parser]
    C13[js/workout-renderer]
    C14[tools/backup]
    C15[tools/import]
    C16[tools/migrate-firestore]
    C5 --> C10
    C6 --> C0
    C6 --> C13
    C6 --> C7
    C6 --> C8
    C6 --> C11
    C6 --> C2
    C6 --> C1
    C11 --> C10
    C11 --> C12
    C13 --> C3
    C13 --> C10
```

### Key Interactions

| From | To | Functions Called |
|------|-----|----------------|
| js/exercise-strategies | js/utils | (import) |
| js/main | js/auth | (import) |
| js/main | js/workout-renderer | (import) |
| js/main | js/navigation | (import) |
| js/main | js/sharing | (import) |
| js/main | js/workout-logger | (import) |
| js/main | js/data/firestore-provider | (import) |
| js/main | js/cache-manager | (import) |
| js/workout-logger | js/utils | (import) |
| js/workout-logger | js/workout-parser | (import) |
| js/workout-renderer | js/domain/interfaces | (import) |
| js/workout-renderer | js/utils | (import) |


## Key Workflows

### main

> **Domain**: tools/import — Handles tools/import functionality

**Entry Point**: `tools/import#main`
**Depth**: 43 function calls

**Contracts**:
- *Ensures*: returns object

**Verified properties**:
- determinism:tools/import#firestoreValue: Function tools/import#firestoreValue is deterministic: same inputs always produce same outputs
- memory:tools/import#firestoreValue: Function tools/import#firestoreValue has constant memory growth
- no-mutation:tools/import#httpRequest: Function tools/import#httpRequest does not modify heap state: frame conditions confirm preservation
- no-mutation:tools/import#importData: Function tools/import#importData does not modify heap state: frame conditions confirm preservation
- complexity:tools/import#importData: Function tools/import#importData has time complexity O(n^3)

1. `tools/import#main` → `process.argv.slice`
2. `tools/import#main` → `args.includes`
3. `tools/import#main` → `args.find`
4. `tools/import#main` → `a.startsWith`
5. `tools/import#main` → `args.indexOf`
6. `tools/import#main` → `console.error`
7. `tools/import#main` → `process.exit`
8. `tools/import#main` → `fs.existsSync`
- ... and 35 more calls

```mermaid
sequenceDiagram
    participant main
    participant slice
    participant includes
    participant find
    participant startsWith
    participant indexOf
    participant error
    participant exit
    main->>slice: slice()
    main->>includes: includes()
    main->>find: find()
    main->>startsWith: startsWith()
    main->>indexOf: indexOf()
    main->>error: error()
    main->>exit: exit()
    Note over main: ... and 28 more calls
```

### main

> **Domain**: tools/backup — Exports Firestore user data and their nested workouts subcollections to a local backup file, translating Firestore's typed REST value format into plain JSON.

**Entry Point**: `tools/backup#main`
**Depth**: 39 function calls

**Contracts**:
- *Ensures*: returns object

**Verified properties**:
- no-mutation:tools/backup#request: Function tools/backup#request does not modify heap state: frame conditions confirm preservation
- determinism:tools/backup#parseFirestoreFields: Function tools/backup#parseFirestoreFields is deterministic: same inputs always produce same outputs
- no-mutation:tools/backup#parseFirestoreFields: Function tools/backup#parseFirestoreFields does not modify heap state: frame conditions confirm preservation
- memory:tools/backup#parseFirestoreFields: Function tools/backup#parseFirestoreFields has constant memory growth
- no-mutation:tools/backup#listDocuments: Function tools/backup#listDocuments does not modify heap state: frame conditions confirm preservation

1. `tools/backup#main` → `process.argv.slice`
2. `tools/backup#main` → `args.includes`
3. `tools/backup#main` → `args.indexOf`
4. `tools/backup#main` → `console.log`
5. `tools/backup#main` → `tools/backup#exportData`
6. `tools/backup#exportData` → `tools/backup#listDocuments`
7. `tools/backup#listDocuments` → `basePath.includes`
8. `tools/backup#listDocuments` → `tools/backup#request`
- ... and 31 more calls

```mermaid
sequenceDiagram
    participant main
    participant slice
    participant includes
    participant indexOf
    participant log
    participant exportData
    participant listDocuments
    participant includes
    main->>slice: slice()
    main->>includes: includes()
    main->>indexOf: indexOf()
    main->>log: log()
    main->>exportData: exportData()
    exportData->>listDocuments: listDocuments()
    listDocuments->>includes: includes()
    Note over main: ... and 24 more calls
```

### findPREntries

> **Domain**: js/exercise-analytics — Computes per-exercise workout analytics — max sets, personal-record entries, and trend visualization HTML — excluding PR detection for time-based exercises where records aren't meaningful.

**Entry Point**: `js/exercise-analytics#findPREntries`
**Depth**: 5 function calls

**Contracts**:
- *Requires*: history is defined
- *Requires*: allHistory is defined
- *Requires*: strategy is defined
- *Ensures*: returns object

**Verified properties**:
- no-mutation:js/exercise-analytics#findPREntries: Function js/exercise-analytics#findPREntries does not modify heap state: frame conditions confirm preservation
- memory:js/exercise-analytics#findPREntries: Function js/exercise-analytics#findPREntries has constant memory growth

1. `js/exercise-analytics#findPREntries` → `strategy.calcWorkingValue`
2. `js/exercise-analytics#findPREntries` → `values.set`
3. `js/exercise-analytics#findPREntries` → `history.forEach`
4. `js/exercise-analytics#findPREntries` → `values.get`
5. `js/exercise-analytics#findPREntries` → `prEntries.add`

```mermaid
sequenceDiagram
    participant findPREntries
    participant calcWorkingValue
    participant set
    participant forEach
    participant get
    participant add
    findPREntries->>calcWorkingValue: calcWorkingValue()
    findPREntries->>set: set()
    findPREntries->>forEach: forEach()
    findPREntries->>get: get()
    findPREntries->>add: add()
```


## Component Index

Components are organized into functional domains. Each has a dedicated detail file in [components/](components/).

### Security

| Component | Key Operations | Detail File | Description |
|-----------|----------------|-------------|-------------|
| js/auth | `setupEventListeners`, `clearError`, `showError` (+6) | [auth.md](components/auth.md) | defines AuthManager; 9 operations: Setup Event Listeners, Clear Error, Show Error and 6 more; depends on firebase-init; 4 verified properties |

### Infrastructure

| Component | Key Operations | Detail File | Description |
|-----------|----------------|-------------|-------------|
| js/cache-manager | `isDevMode`, `getCacheKey`, `hasValidCache` (+4) | [cache-manager.md](components/cache-manager.md) | Manages localStorage-backed caching of workout data — key derivation, validity checks, reads, writes, invalidation, and cache introspection — treating the cache as a best-effort optimization that degrades gracefully when storage is full or unavailable. |
| js/tests | `assert`, `section`, `parseLogText` (+4) | [tests.md](components/tests.md) | Dependency-free inline test runner that validates workout log parsing, warmup detection, HTML escaping, exercise strategy selection, and date formatting against real Hevy paste formats. |
| js/utils | `escapeHtml` | [utils.md](components/utils.md) | 1 operations: Escape Html |

### Data

| Component | Key Operations | Detail File | Description |
|-----------|----------------|-------------|-------------|
| js/data/firestore-provider | `getUserId`, `isAuthenticated`, `getWorkouts` (+4) | [firestore-provider.md](components/firestore-provider.md) | defines FirestoreProvider; 7 operations: Get User Id, Is Authenticated, Get Workouts and 4 more; depends on firebase-init; 10 verified properties |
| tools/backup | `request`, `parseFirestoreValue`, `parseFirestoreFields` (+3) | [backup.md](components/backup.md) | Exports Firestore user data and their nested workouts subcollections to a local backup file, translating Firestore's typed REST value format into plain JSON. |
| tools/import | `firestoreValue`, `httpRequest`, `clearEmulator` (+2) | [import.md](components/import.md) | 5 operations: Firestore Value, Http Request, Clear Emulator and 2 more; 8 verified properties |
| tools/migrate-firestore | `run` | [migrate-firestore.md](components/migrate-firestore.md) | One-off migration script that upgrades existing Firestore workout documents to the current schema by renaming legacy fields (type → routineName, isWarmup → setType) and backfilling newly required fields like source when absent. |

### Core

| Component | Key Operations | Detail File | Description |
|-----------|----------------|-------------|-------------|
| js/domain/interfaces | `groupWorkoutsByRoutine` | [interfaces.md](components/interfaces.md) | Defines the domain's JSDoc type contracts (documentation-only, with no runtime behavior) and provides domain utility helpers such as grouping workouts by routine. |
| js/exercise-strategies | `parseDurationToSeconds`, `formatTotalTime`, `headerCells` (+7) | [exercise-strategies.md](components/exercise-strategies.md) | 10 operations: Parse Duration To Seconds, Format Total Time, Header Cells and 7 more; depends on js/utils; 10 verified properties |
| js/main | `init` | [main.md](components/main.md) | defines App; 1 operations: Init; depends on js/auth, js/workout-renderer, js/navigation |
| js/workout-logger | `setupEventListeners`, `setLoading`, `showSuccess` (+2) | [workout-logger.md](components/workout-logger.md) | defines WorkoutLogger; 5 operations: Setup Event Listeners, Set Loading, Show Success and 2 more; depends on js/utils, js/workout-parser; 8 verified properties |
| js/workout-parser | `parseLogText` | [workout-parser.md](components/workout-parser.md) | Parses free-form workout log text into structured data, inferring the routine name from the first non-empty line, the date via pattern heuristics, and per-set entries in either weighted (weight x reps) or bodyweight (reps-only) formats. |

### Analysis

| Component | Key Operations | Detail File | Description |
|-----------|----------------|-------------|-------------|
| js/exercise-analytics | `calculateMaxSets`, `findPREntries`, `getTrendHtml` | [exercise-analytics.md](components/exercise-analytics.md) | Computes per-exercise workout analytics — max sets, personal-record entries, and trend visualization HTML — excluding PR detection for time-based exercises where records aren't meaningful. |

### Interface

| Component | Key Operations | Detail File | Description |
|-----------|----------------|-------------|-------------|
| js/navigation | `setupEventListeners`, `showPage`, `setupPublicView` (+3) | [navigation.md](components/navigation.md) | Manages page navigation and view switching between public and logged-in states, injecting dev-mode-only UI affordances (dev indicator and cache controls) into the navigation bar for both authenticated and anonymous users. |
| js/sharing | `setupEventListeners`, `generateShareableLink` | [sharing.md](components/sharing.md) | defines SharingManager; 2 operations: Setup Event Listeners, Generate Shareable Link; 1 verified properties |
| js/workout-renderer | `renderHistory`, `renderHistoryPublic`, `renderHistoryForUser` (+12) | [workout-renderer.md](components/workout-renderer.md) | Renders workout history into a tabbed UI, building per-routine and cross-routine exercise views from pre-computed timestamp and exercise-name lookups to avoid repeated parsing during sorting and matching. |


## Cross-Cutting Concerns

### Error Handling Strategy

The codebase defines 2 error types. Error handling strategies: return, exception.

### Concurrency Model

No data races detected across the analyzed codebase.
 70% of objects (33 of 47) are confined to their creation context.
 2 alias relationships exist system-wide.
 Shared state is accessed via 40 tracked permission entries.

[→ Full shared state permissions, concurrency analysis, and separation logic](cross-cutting.md#concurrency-analysis)

### Security Posture

Zero taint flows from untrusted sources to sensitive sinks.
 227 parameter constraints enforce validation at function boundaries.

[→ Full taint analysis, trust boundaries, and parameter constraints](cross-cutting.md#taint-analysis)

### Correctness Properties

470 formal properties verified across the codebase: 131 invariant, 76 structural, 10 correctness, 225 safety, 28 liveness.
 Separation logic analysis inferred 227 preconditions, 34 postconditions, and verified 61 frame conditions.

[→ Aggregate property summary and separation logic details](cross-cutting.md#separation-logic-summary)


## Correctness Properties Summary

**470** correctness properties verified across the codebase.

| Category | Count |
|----------|-------|
| [Invariant](cross-cutting.md#invariant-properties) | 131 |
| [Structural](cross-cutting.md#structural-properties) | 76 |
| [Correctness](cross-cutting.md#correctness-properties) | 10 |
| [Safety](cross-cutting.md#safety-properties) | 225 |
| [Liveness](cross-cutting.md#liveness-properties) | 28 |

**Safety** (representative):
- Variable textContent is guaranteed to be non-null
- Variable class is guaranteed to be non-null

**Invariant** (representative):
- Function js/auth#AuthManager.setLoading is deterministic: same inputs always produce same outputs
- Function js/auth#AuthManager.setLoading does not modify heap state: frame conditions confirm preservation

**Structural** (representative):
- Function js/auth#AuthManager.setLoading has time complexity O(1)
- Function js/auth#AuthManager.setLoading has constant memory growth

**Liveness** (representative):
- Variable `AUTH_ERRORS` is shared between 2 concurrent contexts with read-only access each

**Correctness** (representative):
- Function js/exercise-analytics#calculateMaxSets returns the sum of elements over the input collection

[→ Full property listing](cross-cutting.md#aggregate-correctness-properties)


## Data Structures Summary

| Structure | Type | Module | Fields |
|-----------|------|--------|--------|
| AuthManager | class | js/auth | 0, 10 methods |
| CacheManager | class | js/cache-manager | 0, 8 methods |
| FirestoreProvider | class | js/data/firestore-provider | 1, 7 methods |
| DomainUtils | class | js/domain/interfaces | 0, 1 methods |
| App | class | js/main | 0, 2 methods |
| NavigationManager | class | js/navigation | 0, 7 methods |
| SharingManager | class | js/sharing | 0, 3 methods |
| WorkoutLogger | class | js/workout-logger | 0, 6 methods |
| WorkoutParser | class | js/workout-parser | 0, 1 methods |
| WorkoutRenderer | class | js/workout-renderer | 0, 16 methods |

[→ Full data structure specifications in component files](components/)


## Testing Strategy

### Unit Tests

**Scope**: 17 components, 470 correctness properties.

**Priority targets** (most verified properties):

- `js/workout-renderer` — 15 properties
- `js/exercise-analytics` — 13 properties
- `js/cache-manager` — 12 properties
- `js/data/firestore-provider` — 10 properties
- `js/exercise-strategies` — 10 properties

**Error path coverage** (most error conditions):

- `js/workout-parser` — 3 throw paths
- `tools/backup` — 1 throw paths

### Property-Based Tests

**470** properties to verify across 5 categories:

- Invariant: 131
- Structural: 76
- Correctness: 10
- Safety: 225
- Liveness: 28

**Configuration**: Minimum 100 iterations per property test.

### Integration Tests

**Key workflows to cover** (deepest call chains):

- `tools/import#main` — 43 function calls
- `tools/backup#main` — 39 function calls
- `js/exercise-analytics#findPREntries` — 5 function calls

### Concurrency Tests

40 shared state entries should be tested under concurrent access.
