# Structure

## Data Flow

```
User pastes text → WorkoutParser.parseLogText() → Workout object
  → WorkoutLogger saves to Firestore: users/{uid}/workouts/{id}
  → WorkoutRenderer fetches all workouts → groups by routine → renders tabs
    → Each tab: exercises from current routine only
    → Cross-routine data: separate tbody sections (faded preview + collapsible)
    → All in one <table> per exercise for column alignment
```

## Rendering Architecture
- One `<table>` per exercise with multiple `<tbody>` sections:
  - Main rows (first 5)
  - Older rows (`<tbody class="collapse">`)
  - Cross-routine preview (2 faded rows, `<tbody class="cross-routine-preview">`)
  - Cross-routine expanded (`<tbody class="collapse cross-routine-preview">`)
- `maxSets` computed from both current + cross-routine history for column alignment
- Cross-routine rows pass `canDelete` for Action column alignment but null `workoutId` to suppress buttons
- Collapse IDs use `safeId(name)` + incrementing counter (not `escapeHtml`, not `Date.now()`)

## Legacy Data
Some old workouts use `type` instead of `routineName`. Fallback `|| workout.type` exists in `DomainUtils.groupWorkoutsByRoutine` and renderer's `groupExercisesByName`.
