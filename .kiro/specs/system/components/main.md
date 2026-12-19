# Main

> Module: `js/main` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles js/main functionality

## Data Structures

### App (class)

## Operations

### js/main#App.constructor

```pseudocode
FUNCTION App.constructor(): object
OUTPUT: object

BEGIN
  init()
END
```

**Postconditions**:
- result ∈ `object`

### js/main#App.init

```pseudocode
FUNCTION App.init(): object
OUTPUT: object

BEGIN
  dataProvider ← new FirestoreProvider()
  cacheManager ← new CacheManager()
  workoutRenderer ← new WorkoutRenderer(dataProvider, cacheManager)
  navigationManager ← new NavigationManager(workoutRenderer, () → dataProvider.getUserId(), cacheManager)
  authManager ← new AuthManager()
  sharingManager ← new SharingManager(dataProvider)
  workoutLogger ← new WorkoutLogger(dataProvider, navigationManager, cacheManager)
  authManager.initAuthStateListener()
  navigationManager.setupPublicView()
END
```

**Postconditions**:
- result ∈ `object`

**Confinement**:
- `workoutRenderer (in js/main#App.init)` — confined
- `navigationManager (in js/main#App.init)` — confined
- `authManager (in js/main#App.init)` — confined
- `sharingManager (in js/main#App.init)` — confined
- `workoutLogger (in js/main#App.init)` — confined

## Dependencies

| Dependency | Relationship |
|------------|-------------|
| `js/auth` | imports |
| `js/workout-renderer` | imports |
| `js/navigation` | imports |
| `js/sharing` | imports |
| `js/workout-logger` | imports |
| `js/data/firestore-provider` | imports |
| `js/cache-manager` | imports |
