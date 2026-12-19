# Workout-renderer

> Module: `js/workout-renderer` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Renders workout history into a tabbed UI, building per-routine and cross-routine exercise views from pre-computed timestamp and exercise-name lookups to avoid repeated parsing during sorting and matching.. Design notes: Timestamps are parsed once up front and reused across all sort operations, and an exercise-by-name map is built once — both are deliberate precomputations to keep rendering from becoming O(n) parse work per sort/lookup.; History for an exercise is assembled from two distinct sources: the current routine's own exercises, plus cross-routine entries derived from the shared name map, explicitly filtered to matching exercise names and with the current routine excluded to prevent duplicates.; Sort order is fixed to newest-first by date, driven by the cached timestamps rather than re-derived from raw records.

## Data Structures

### WorkoutRenderer (class)

## Operations

### js/workout-renderer#WorkoutRenderer.constructor

```pseudocode
FUNCTION WorkoutRenderer.constructor(dataProvider: object, cacheManager: object): object
INPUT: dataProvider, cacheManager
OUTPUT: object

BEGIN
  dataProvider ← dataProvider
  cacheManager ← cacheManager
  tabsContainer ← document.getElementById("tab-buttons-container")
  contentsContainer ← document.getElementById("tab-contents-container")
  noHistoryMessage ← document.getElementById("no-history-message")
  setupDeleteListeners()
END
```

**Preconditions**:
- `dataProvider` ≠ null
- `cacheManager` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById

**Preserves** (not modified):
- `dataProvider` remains unchanged
- `cacheManager` remains unchanged

### js/workout-renderer#WorkoutRenderer.renderHistory

```pseudocode
FUNCTION WorkoutRenderer.renderHistory(): object
OUTPUT: object

BEGIN
  IF NOT dataProvider.isAuthenticated() THEN
  uid ← dataProvider.getUserId()
  renderHistoryForUser(uid, true)
END
```

**Postconditions**:
- result ∈ `object`

### js/workout-renderer#WorkoutRenderer.renderHistoryPublic

```pseudocode
FUNCTION WorkoutRenderer.renderHistoryPublic(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
  renderHistoryForUser(uid, false)
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `uid` remains unchanged

### js/workout-renderer#WorkoutRenderer.renderHistoryForUser

```pseudocode
FUNCTION WorkoutRenderer.renderHistoryForUser(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
  clearTabs()
  noHistoryMessage.classList.add("d-none")
  contentsContainer.innerHTML ← '<div class="text-center py-4"><span class="spinner-border text-primary"></span></div>'
  canDelete ← canDelete
  IF cacheManager.hasValidCache(uid) THEN
    cachedWorkouts ← cacheManager.getCachedData(uid)
    IF cachedWorkouts AND cachedWorkouts.length > 0 THEN
      workoutsWithIds ← {…}
      renderWorkoutTabs(workoutsWithIds, canDelete)
      showCacheStatus(uid, true)
      RETURN
    workouts ← dataProvider.getWorkouts({ uid })
    IF workouts.length = 0 THEN
      contentsContainer.innerHTML ← ""
      noHistoryMessage.classList.remove("d-none")
      RETURN
    cacheManager.setCachedData(uid, workouts)
    renderWorkoutTabs(workouts, canDelete)
    showCacheStatus(uid, false)
    LOG_ERROR("Error fetching workouts:", error)
    contentsContainer.innerHTML ← ""
    noHistoryMessage.classList.remove("d-none")
    noHistoryMessage.innerHTML ← `
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `classList`: classList ≠ null — Dereferenced via classList.add
- `cachedWorkouts`: cachedWorkouts ≠ null — Dereferenced via cachedWorkouts.length
- `w`: w ≠ null — Dereferenced via w.id
- `workouts`: workouts ≠ null — Dereferenced via workouts.length

**Preserves** (not modified):
- `uid` remains unchanged

### js/workout-renderer#WorkoutRenderer.clearTabs

```pseudocode
FUNCTION WorkoutRenderer.clearTabs(): object
OUTPUT: object

BEGIN
  tabsContainer.innerHTML ← ""
  contentsContainer.innerHTML ← ""
END
```

**Postconditions**:
- result ∈ `object`

### js/workout-renderer#WorkoutRenderer.renderWorkoutTabs

```pseudocode
FUNCTION WorkoutRenderer.renderWorkoutTabs(workouts: object): object
INPUT: workouts
OUTPUT: object

BEGIN
  contentsContainer.innerHTML ← ""
  FOR (w OF workouts)
    IF w._ts = undefined THEN
  allExerciseMap ← #groupExercisesByName(workouts)
  workoutsByRoutine ← DomainUtils.groupWorkoutsByRoutine(workouts)
  isFirst ← true
  Object.entries(workoutsByRoutine)
      .sort(([, a], [, b]) → {)
        latestA = Math.max(...a.map((w) → w._ts));
        latestB = Math.max(...b.map((w) → w._ts));
        RETURN latestB - latestA;
      }).forEach(…
END
```

**Preconditions**:
- `workouts` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `w`: w ≠ null — Dereferenced via w._ts
- `DomainUtils`: DomainUtils ≠ null — Dereferenced via DomainUtils.groupWorkoutsByRoutine
- `a`: a ≠ null — Dereferenced via a.map
- `b`: b ≠ null — Dereferenced via b.map
- `button`: button ≠ null — Dereferenced via button.classList
- `content`: content ≠ null — Dereferenced via content.classList

**Preserves** (not modified):
- `workouts` remains unchanged

**Confinement**:
- `_ts (in js/workout-renderer#WorkoutRenderer.renderWorkoutTabs)` — confined

### js/workout-renderer#WorkoutRenderer.createTab

```pseudocode
FUNCTION WorkoutRenderer.createTab(routineName: object, workouts: object, canDelete: object, index: object, allExerciseMap: object): object
INPUT: routineName, workouts, canDelete, index, allExerciseMap
OUTPUT: object

BEGIN
  tabId ← `tab-${routineName.replace(/\s+/g, "-").toLowerCase()}-${index}`
  button ← createTabButton(routineName, tabId, workouts)
  content ← createTabContent(workouts, canDelete, tabId, routineName, allExerciseMap)
  button.onclick ← () → activateTab(button, content)
  RETURN { button, content }
END
```

**Preconditions**:
- `routineName` ≠ null
- `workouts` ≠ null
- `canDelete` ≠ null
- `index` ≠ null
- `allExerciseMap` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `button`: button ≠ null — Dereferenced via button.onclick

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `routineName` remains unchanged
- `workouts` remains unchanged
- `canDelete` remains unchanged
- `index` remains unchanged
- `allExerciseMap` remains unchanged

**Confinement**:
- `onclick (in js/workout-renderer#WorkoutRenderer.createTab)` — confined

### js/workout-renderer#WorkoutRenderer.createTabButton

```pseudocode
FUNCTION WorkoutRenderer.createTabButton(routineName: object, tabId: object, workouts: object): object
INPUT: routineName, tabId, workouts
OUTPUT: object

BEGIN
  button ← document.createElement("button")
  daysAgo ← ""
  IF workouts.length > 0 THEN
    latest ← Math.max(...workouts.map((w) → w._ts).filter((t) → t > 0))
    IF latest > 0 THEN
      days ← Math.floor((Date.now() - latest) / MS_PER_DAY)
      daysAgo ← `<br><small class="tab-days-ago">${days === 0 ? "Today" : days === 1 ? "1 day ago" : days + "d ago"}</small>`
  button.innerHTML ← `<i class="bi bi-calendar-check me-2"></i>${escapeHtml(routineName)}${daysAgo}`
  button.classList.add("nav-link", "btn", "btn-outline-primary", "mx-1")
  button.setAttribute("data-bs-toggle", "pill")
  button.setAttribute("data-bs-target", `#${tabId}`)
  button.setAttribute("role", "tab")
  tabsContainer.appendChild(button)
  RETURN button
END
```

**Preconditions**:
- `routineName` ≠ null
- `tabId` ≠ null
- `workouts` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.createElement
- `workouts`: workouts ≠ null — Dereferenced via workouts.length
- `w`: w ≠ null — Dereferenced via w._ts
- `button`: button ≠ null — Dereferenced via button.innerHTML

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `routineName` remains unchanged
- `tabId` remains unchanged

**Refinement Types**:
- `{workouts: object | workouts >= 1}`

### js/workout-renderer#WorkoutRenderer.createTabContent

```pseudocode
FUNCTION WorkoutRenderer.createTabContent(workouts: object, canDelete: object, tabId: object, routineName: object, allExerciseMap: object): object
INPUT: workouts, canDelete, tabId, routineName, allExerciseMap
OUTPUT: object

BEGIN
  content ← document.createElement("div")
  content.classList.add("tab-pane", "fade")
  content.id ← tabId
  content.setAttribute("role", "tabpanel")
  exerciseNames ← new Set()
  workouts.forEach((w) → w.exercises.forEach((ex) → exerciseNames.add(ex.name)))
  currentExercises ← #groupExercisesByName(workouts)
  crossExercises ← {}
  FOR (name OF exerciseNames)
    all ← allExerciseMap[name] OR []
    cross ← all.filter((e) → e.routineName ≠ routineName)
    IF cross.length > 0 THEN
      crossExercises[name] = cross.map((e) → ({ ...e, _fromOtherRoutine: true }))
  content.innerHTML ← generateExerciseTablesHTML(currentExercises, crossExercises, canDelete)
  contentsContainer.appendChild(content)
  RETURN content
END
```

**Preconditions**:
- `workouts` ≠ null
- `canDelete` ≠ null
- `tabId` ≠ null
- `routineName` ≠ null
- `allExerciseMap` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.createElement
- `content`: content ≠ null — Dereferenced via content.classList
- `workouts`: workouts ≠ null — Dereferenced via workouts.forEach
- `w`: w ≠ null — Dereferenced via w.exercises
- `ex`: ex ≠ null — Dereferenced via ex.name
- `all`: all ≠ null — Dereferenced via all.filter
- `e`: e ≠ null — Dereferenced via e.routineName
- `cross`: cross ≠ null — Dereferenced via cross.length

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `canDelete` remains unchanged
- `tabId` remains unchanged
- `routineName` remains unchanged
- `allExerciseMap` remains unchanged

**Loop Invariants**:
- crossExercises: map(key-value-pairs)

**Confinement**:
- `exerciseNames (in js/workout-renderer#WorkoutRenderer.createTabContent)` — confined

### js/workout-renderer#WorkoutRenderer.activateTab

```pseudocode
FUNCTION WorkoutRenderer.activateTab(activeButton: object, activeContent: object): object
INPUT: activeButton, activeContent
OUTPUT: object

BEGIN
  tabsContainer.querySelectorAll(".nav-link").forEach((b) → b.classList.remove("active"))
  contentsContainer.querySelectorAll(".tab-pane").forEach((c) → c.classList.remove("show", "active"))
  activeButton.classList.add("active")
  activeContent.classList.add("show", "active")
END
```

**Preconditions**:
- `activeButton` ≠ null
- `activeContent` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `b`: b ≠ null — Dereferenced via b.classList
- `c`: c ≠ null — Dereferenced via c.classList
- `activeButton`: activeButton ≠ null — Dereferenced via activeButton.classList
- `activeContent`: activeContent ≠ null — Dereferenced via activeContent.classList

### js/workout-renderer#WorkoutRenderer.#groupExercisesByName

```pseudocode
FUNCTION WorkoutRenderer.#groupExercisesByName(workouts: object): object
INPUT: workouts
OUTPUT: object

BEGIN
  exercises ← {}
  workouts.forEach(…)
  Object.values(exercises).forEach(…)
  RETURN exercises
END
```

**Preconditions**:
- `workouts` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `workouts`: workouts ≠ null — Dereferenced via workouts.forEach
- `workout`: workout ≠ null — Dereferenced via workout.exercises
- `exerciseNameFilter`: exerciseNameFilter ≠ null — Dereferenced via exerciseNameFilter.has
- `exercise`: exercise ≠ null — Dereferenced via exercise.name
- `entries`: entries ≠ null — Dereferenced via entries.sort
- `b`: b ≠ null — Dereferenced via b._ts
- `a`: a ≠ null — Dereferenced via a._ts

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

### js/workout-renderer#WorkoutRenderer.deleteWorkout

```pseudocode
FUNCTION WorkoutRenderer.deleteWorkout(workoutId: object): object
INPUT: workoutId
OUTPUT: object

BEGIN
    dataProvider.deleteWorkout(workoutId)
    uid ← dataProvider.getUserId()
    IF uid THEN
    renderHistory()
    LOG_ERROR("Error deleting workout:", error)
    #showError("Failed to delete workout. Please try again.")
END
```

**Preconditions**:
- `workoutId` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `workoutId` remains unchanged

### js/workout-renderer#WorkoutRenderer.#showError

```pseudocode
FUNCTION WorkoutRenderer.#showError(message: object): object
INPUT: message
OUTPUT: object

BEGIN
  toast ← document.createElement("div")
  toast.className ← "alert alert-danger alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3"
  toast.style.zIndex ← "9999"
  toast.innerHTML ← `<i class="bi bi-exclamation-circle me-2"></i>${escapeHtml( …)
  document.body.appendChild(toast)
  setTimeout(() → toast.remove(), 5000)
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

### js/workout-renderer#WorkoutRenderer.showCacheStatus

```pseudocode
FUNCTION WorkoutRenderer.showCacheStatus(uid: object, fromCache: object): object
INPUT: uid, fromCache
OUTPUT: object

BEGIN
  urlParams ← new URLSearchParams(window.location.search)
  IF NOT cacheManager.isDevMode() AND NOT urlParams.has("cache") THEN
  statusDiv ← document.getElementById("cache-status") OR #createCacheStatusDiv()
  IF cacheManager.isDevMode() THEN
    deleteMsg ← canDelete ? " | Delete buttons enabled" : ""
    statusDiv.innerHTML ← `
    RETURN
  cacheInfo ← cacheManager.getCacheInfo(uid)
  html ← {…}
  IF cacheInfo.exists THEN
    html += `<br><small>Cached: ${cacheInfo.timestamp} | Age: ${cacheInfo.age} min | Remaining: ${cacheInfo.remainingTime} m…
  html += `<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`
  statusDiv.innerHTML ← html
END
```

**Preconditions**:
- `uid` ≠ null
- `fromCache` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `window`: window ≠ null — Dereferenced via window.location
- `document`: document ≠ null — Dereferenced via document.getElementById
- `statusDiv`: statusDiv ≠ null — Dereferenced via statusDiv.innerHTML
- `cacheManager`: cacheManager.state = open — Resource closed but may not be open
- `cacheInfo`: cacheInfo ≠ null — Dereferenced via cacheInfo.exists

**Ensures**:
- `cacheManager`: cacheManager.state = closed — Resource closed via if (this.cacheManager.isDevMode()) {
      const deleteMsg =

**Preserves** (not modified):
- `uid` remains unchanged
- `fromCache` remains unchanged

**Confinement**:
- `urlParams (in js/workout-renderer#WorkoutRenderer.showCacheStatus)` — confined

### js/workout-renderer#WorkoutRenderer.#createCacheStatusDiv

```pseudocode
FUNCTION WorkoutRenderer.#createCacheStatusDiv(): object
OUTPUT: object

BEGIN
  div ← document.createElement("div")
  div.id ← "cache-status"
  div.className ← "container mt-2"
  navbar ← document.querySelector(".navbar")
  IF navbar AND navbar.nextSibling THEN
  RETURN div
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.createElement
- `div`: div ≠ null — Dereferenced via div.id
- `navbar`: navbar ≠ null — Dereferenced via navbar.nextSibling

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

### js/workout-renderer#WorkoutRenderer.setupDeleteListeners

```pseudocode
FUNCTION WorkoutRenderer.setupDeleteListeners(): object
OUTPUT: object

BEGIN
  contentsContainer.addEventListener(…)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `event`: event ≠ null — Dereferenced via event.target
- `btn`: btn ≠ null — Dereferenced via btn.getAttribute

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| no-mutation:js/workout-renderer#WorkoutRenderer.constructor | invariant | Function js/workout-renderer#WorkoutRenderer.constructor does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/workout-renderer#WorkoutRenderer.renderHistoryPublic | invariant | Function js/workout-renderer#WorkoutRenderer.renderHistoryPublic does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/workout-renderer#WorkoutRenderer.renderHistoryForUser | invariant | Function js/workout-renderer#WorkoutRenderer.renderHistoryForUser does not modify heap state: frame conditions confirm preservation |
| determinism:js/workout-renderer#WorkoutRenderer.clearTabs | invariant | Function js/workout-renderer#WorkoutRenderer.clearTabs is deterministic: same inputs always produce same outputs |
| complexity:js/workout-renderer#WorkoutRenderer.clearTabs | structural | Function js/workout-renderer#WorkoutRenderer.clearTabs has time complexity O(1) |
| memory:js/workout-renderer#WorkoutRenderer.clearTabs | structural | Function js/workout-renderer#WorkoutRenderer.clearTabs has constant memory growth |
| no-mutation:js/workout-renderer#WorkoutRenderer.renderWorkoutTabs | invariant | Function js/workout-renderer#WorkoutRenderer.renderWorkoutTabs does not modify heap state: frame conditions confirm preservation |
| memory:js/workout-renderer#WorkoutRenderer.renderWorkoutTabs | structural | Function js/workout-renderer#WorkoutRenderer.renderWorkoutTabs has constant memory growth |
| no-mutation:js/workout-renderer#WorkoutRenderer.createTab | invariant | Function js/workout-renderer#WorkoutRenderer.createTab does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/workout-renderer#WorkoutRenderer.createTabButton | invariant | Function js/workout-renderer#WorkoutRenderer.createTabButton does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/workout-renderer#WorkoutRenderer.createTabContent | invariant | Function js/workout-renderer#WorkoutRenderer.createTabContent does not modify heap state: frame conditions confirm preservation |
| memory:js/workout-renderer#WorkoutRenderer.createTabContent | structural | Function js/workout-renderer#WorkoutRenderer.createTabContent has constant memory growth |
| no-mutation:js/workout-renderer#WorkoutRenderer.deleteWorkout | invariant | Function js/workout-renderer#WorkoutRenderer.deleteWorkout does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/workout-renderer#WorkoutRenderer.#showError | invariant | Function js/workout-renderer#WorkoutRenderer.#showError does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/workout-renderer#WorkoutRenderer.showCacheStatus | invariant | Function js/workout-renderer#WorkoutRenderer.showCacheStatus does not modify heap state: frame conditions confirm preservation |

## Dependencies

| Dependency | Relationship |
|------------|-------------|
| `js/domain/interfaces` | imports |
| `js/utils` | imports |
