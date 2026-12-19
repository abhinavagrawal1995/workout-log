# Workout-logger

> Module: `js/workout-logger` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles js/workout-logger functionality

## Data Structures

### WorkoutLogger (class)

## Operations

### js/workout-logger#WorkoutLogger.constructor

```pseudocode
FUNCTION WorkoutLogger.constructor(dataProvider: object, navigationManager: object, cacheManager: object): object
INPUT: dataProvider, navigationManager, cacheManager
OUTPUT: object

BEGIN
  dataProvider ← dataProvider
  navigationManager ← navigationManager
  cacheManager ← cacheManager
  logInput ← document.getElementById('log-input')
  errorMessageDiv ← document.getElementById('error-message')
  logBtn ← document.getElementById('log-btn')
  setupEventListeners()
END
```

**Preconditions**:
- `dataProvider` ≠ null
- `navigationManager` ≠ null
- `cacheManager` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById

**Preserves** (not modified):
- `dataProvider` remains unchanged
- `navigationManager` remains unchanged
- `cacheManager` remains unchanged

### js/workout-logger#WorkoutLogger.setupEventListeners

```pseudocode
FUNCTION WorkoutLogger.setupEventListeners(): object
OUTPUT: object

BEGIN
  IF logBtn THEN
END
```

**Postconditions**:
- result ∈ `object`

### js/workout-logger#WorkoutLogger.setLoading

```pseudocode
FUNCTION WorkoutLogger.setLoading(loading: object): object
INPUT: loading
OUTPUT: object

BEGIN
  logBtn.disabled ← loading
  logBtn.innerHTML ← loading
END
```

**Preconditions**:
- `loading` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `loading` remains unchanged

### js/workout-logger#WorkoutLogger.showSuccess

```pseudocode
FUNCTION WorkoutLogger.showSuccess(message: object): object
INPUT: message
OUTPUT: object

BEGIN
  toast ← document.createElement('div')
  toast.className ← 'alert alert-success alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3…
  toast.style.zIndex ← '9999'
  toast.innerHTML ← `<i class="bi bi-check-circle me-2"></i>${escapeHtml( …)
  document.body.appendChild(toast)
  setTimeout(() → toast.remove(), 3000)
END
```

**Preconditions**:
- `message` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.createElement
- `toast`: toast ≠ null — Dereferenced via toast.className

**Preserves** (not modified):
- `message` remains unchanged

### js/workout-logger#WorkoutLogger.#validateWorkout

```pseudocode
FUNCTION WorkoutLogger.#validateWorkout(workout: object): object
INPUT: workout
OUTPUT: object

BEGIN
  IF NOT workout.routineName OR typeof workout.routineName ≠ "string" THEN
  IF NOT workout.date OR typeof workout.date ≠ "string" THEN
  IF NOT Array.isArray(workout.exercises) OR workout.exercises.length = 0 THEN
  FOR (ex OF workout.exercises)
    IF NOT ex.name OR typeof ex.name ≠ "string" THEN
    IF NOT Array.isArray(ex.sets) OR ex.sets.length = 0 THEN
    FOR (set OF ex.sets)
      IF NOT set.setType THEN
      hasData ← set.load ≠ undefined OR set.reps ≠ undefined OR set.duration ≠ undefined
      IF NOT hasData THEN
  RETURN null
END
```

**Preconditions**:
- `workout` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `workout`: workout ≠ null — Dereferenced via workout.routineName
- `ex`: ex ≠ null — Dereferenced via ex.name
- `set`: set ≠ null — Dereferenced via set.setType

### js/workout-logger#WorkoutLogger.logWorkout

```pseudocode
FUNCTION WorkoutLogger.logWorkout(): object
OUTPUT: object

BEGIN
  logText ← logInput.value.trim()
  errorMessageDiv.textContent ← ''
  errorMessageDiv.classList.add('d-none')
  IF NOT logText THEN
    errorMessageDiv.textContent ← "Please paste a workout log."
    errorMessageDiv.classList.remove('d-none')
    RETURN
  workout ← undefined
  validationError ← #validateWorkout(workout)
  IF validationError THEN
    errorMessageDiv.textContent ← validationError
    errorMessageDiv.classList.remove('d-none')
    RETURN
  setLoading(true)
    IF isDuplicate THEN
      errorMessageDiv.textContent ← `A workout for ${workout.routineName} already exists for ${workout.date}.`
      errorMessageDiv.classList.remove('d-none')
      RETURN
    dataProvider.saveWorkout(workout)
    uid ← dataProvider.getUserId()
    IF uid THEN
    logInput.value ← ""
    showSuccess("Workout logged!")
    navigationManager.showPage('output-page')
    errorMessageDiv.textContent ← "Failed to save workout. Please try again."
    errorMessageDiv.classList.remove('d-none')
    setLoading(false)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `value`: value ≠ null — Dereferenced via value.trim
- `classList`: classList ≠ null — Dereferenced via classList.add
- `WorkoutParser`: WorkoutParser ≠ null — Dereferenced via WorkoutParser.parseLogText
- `error`: error ≠ null — Dereferenced via error.message
- `workout`: workout ≠ null — Dereferenced via workout.date

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| no-mutation:js/workout-logger#WorkoutLogger.constructor | invariant | Function js/workout-logger#WorkoutLogger.constructor does not modify heap state: frame conditions confirm preservation |
| determinism:js/workout-logger#WorkoutLogger.setLoading | invariant | Function js/workout-logger#WorkoutLogger.setLoading is deterministic: same inputs always produce same outputs |
| no-mutation:js/workout-logger#WorkoutLogger.setLoading | invariant | Function js/workout-logger#WorkoutLogger.setLoading does not modify heap state: frame conditions confirm preservation |
| complexity:js/workout-logger#WorkoutLogger.setLoading | structural | Function js/workout-logger#WorkoutLogger.setLoading has time complexity O(1) |
| memory:js/workout-logger#WorkoutLogger.setLoading | structural | Function js/workout-logger#WorkoutLogger.setLoading has constant memory growth |
| no-mutation:js/workout-logger#WorkoutLogger.showSuccess | invariant | Function js/workout-logger#WorkoutLogger.showSuccess does not modify heap state: frame conditions confirm preservation |
| determinism:js/workout-logger#WorkoutLogger.#validateWorkout | invariant | Function js/workout-logger#WorkoutLogger.#validateWorkout is deterministic: same inputs always produce same outputs |
| memory:js/workout-logger#WorkoutLogger.#validateWorkout | structural | Function js/workout-logger#WorkoutLogger.#validateWorkout has constant memory growth |

## Dependencies

| Dependency | Relationship |
|------------|-------------|
| `js/utils` | imports |
| `js/workout-parser` | imports |
