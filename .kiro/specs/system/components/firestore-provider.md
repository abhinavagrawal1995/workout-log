# Firestore-provider

> Module: `js/data/firestore-provider` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles js/data/firestore-provider functionality

## Data Structures

### FirestoreProvider (class)

| Field | Type | Nullability | Description |
|-------|------|-------------|-------------|
| canDelete | `any` | required |  |

## Operations

### js/data/firestore-provider#FirestoreProvider.getUserId

```pseudocode
FUNCTION FirestoreProvider.getUserId(): object
OUTPUT: object

BEGIN
  RETURN auth.currentUser?.uid ?? null
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `auth`: auth ≠ null — Dereferenced via auth.currentUser

### js/data/firestore-provider#FirestoreProvider.isAuthenticated

```pseudocode
FUNCTION FirestoreProvider.isAuthenticated(): object
OUTPUT: object

BEGIN
  RETURN auth.currentUser ≠ null
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `auth`: auth ≠ null — Dereferenced via auth.currentUser

### js/data/firestore-provider#FirestoreProvider.getWorkouts

```pseudocode
FUNCTION FirestoreProvider.getWorkouts(): object
OUTPUT: object

BEGIN
  targetUid ← uid ?? getUserId()
  IF NOT targetUid THEN
  snap ← getDocs(collection(db, "users", targetUid, "workouts"))
  IF snap.empty THEN
  RETURN snap.docs.map((d) → ({ ...d.data(), id: d.id }))
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `snap`: snap ≠ null — Dereferenced via snap.empty
- `d`: d ≠ null — Dereferenced via d.data

### js/data/firestore-provider#FirestoreProvider.deleteWorkout

```pseudocode
FUNCTION FirestoreProvider.deleteWorkout(workoutId: object): object
INPUT: workoutId
OUTPUT: object

BEGIN
  uid ← getUserId()
  IF NOT uid THEN
  deleteDoc(doc(db, "users", uid, "workouts", workoutId))
END
```

**Preconditions**:
- `workoutId` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `workoutId` remains unchanged

### js/data/firestore-provider#FirestoreProvider.saveWorkout

```pseudocode
FUNCTION FirestoreProvider.saveWorkout(workout: object): object
INPUT: workout
OUTPUT: object

BEGIN
  uid ← getUserId()
  IF NOT uid THEN
  ref ← addDoc(collection(db, "users", uid, "workouts"), workout)
  RETURN ref.id
END
```

**Preconditions**:
- `workout` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `ref`: ref ≠ null — Dereferenced via ref.id

**Preserves** (not modified):
- `workout` remains unchanged

### js/data/firestore-provider#FirestoreProvider.createShareLink

```pseudocode
FUNCTION FirestoreProvider.createShareLink(): object
OUTPUT: object

BEGIN
  uid ← getUserId()
  IF NOT uid THEN
  setDoc(doc(db, "publicLinks", uid), { created: new Date() })
END
```

**Postconditions**:
- result ∈ `object`

### js/data/firestore-provider#FirestoreProvider.hasDuplicate

```pseudocode
FUNCTION FirestoreProvider.hasDuplicate(date: object, routineName: object): object
INPUT: date, routineName
OUTPUT: object

BEGIN
  uid ← getUserId()
  IF NOT uid THEN
    q ← {…}
    snap ← getDocs(q)
    FOR (d OF snap.docs)
      data ← d.data()
      existing ← data.routineName
      IF existing = routineName THEN
    RETURN false
END
```

**Preconditions**:
- `date` ≠ null
- `routineName` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `snap`: snap ≠ null — Dereferenced via snap.docs
- `d`: d ≠ null — Dereferenced via d.data
- `data`: data ≠ null — Dereferenced via data.routineName

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `date` remains unchanged
- `routineName` remains unchanged

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| determinism:js/data/firestore-provider#FirestoreProvider.getUserId | invariant | Function js/data/firestore-provider#FirestoreProvider.getUserId is deterministic: same inputs always produce same outputs |
| complexity:js/data/firestore-provider#FirestoreProvider.getUserId | structural | Function js/data/firestore-provider#FirestoreProvider.getUserId has time complexity O(1) |
| memory:js/data/firestore-provider#FirestoreProvider.getUserId | structural | Function js/data/firestore-provider#FirestoreProvider.getUserId has constant memory growth |
| determinism:js/data/firestore-provider#FirestoreProvider.isAuthenticated | invariant | Function js/data/firestore-provider#FirestoreProvider.isAuthenticated is deterministic: same inputs always produce same outputs |
| complexity:js/data/firestore-provider#FirestoreProvider.isAuthenticated | structural | Function js/data/firestore-provider#FirestoreProvider.isAuthenticated has time complexity O(1) |
| memory:js/data/firestore-provider#FirestoreProvider.isAuthenticated | structural | Function js/data/firestore-provider#FirestoreProvider.isAuthenticated has constant memory growth |
| no-mutation:js/data/firestore-provider#FirestoreProvider.deleteWorkout | invariant | Function js/data/firestore-provider#FirestoreProvider.deleteWorkout does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/data/firestore-provider#FirestoreProvider.saveWorkout | invariant | Function js/data/firestore-provider#FirestoreProvider.saveWorkout does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/data/firestore-provider#FirestoreProvider.hasDuplicate | invariant | Function js/data/firestore-provider#FirestoreProvider.hasDuplicate does not modify heap state: frame conditions confirm preservation |
| memory:js/data/firestore-provider#FirestoreProvider.hasDuplicate | structural | Function js/data/firestore-provider#FirestoreProvider.hasDuplicate has constant memory growth |

## Dependencies

| Dependency | Relationship |
|------------|-------------|
| `firebase-init` | imports |
