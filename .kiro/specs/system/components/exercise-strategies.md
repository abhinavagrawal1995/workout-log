# Exercise-strategies

> Module: `js/exercise-strategies` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles js/exercise-strategies functionality

## Operations

### js/exercise-strategies#parseDurationToSeconds

```pseudocode
FUNCTION parseDurationToSeconds(duration: object): object
INPUT: duration
OUTPUT: object

BEGIN
  IF NOT duration OR duration = "-" THEN
  str ← duration.toLowerCase().trim()
  colonMatch ← str.match(/^(\d+):(\d+)$/)
  IF colonMatch THEN
  total ← 0
  minMatch ← str.match(/(\d+)\s*min/)
  secMatch ← str.match(/(\d+)\s*s/)
  IF minMatch THEN
  IF secMatch THEN
  IF NOT minMatch AND NOT secMatch THEN
    numMatch ← str.match(/(\d+)/)
    IF numMatch THEN
  RETURN total
END
```

**Preconditions**:
- `duration` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `duration`: duration ≠ null — Dereferenced via duration.toLowerCase
- `str`: str ≠ null — Dereferenced via str.match
- `colonMatch`: colonMatch.length > 0 — Indexed or popped from colonMatch
- `minMatch`: minMatch.length > 0 — Indexed or popped from minMatch
- `secMatch`: secMatch.length > 0 — Indexed or popped from secMatch
- `numMatch`: numMatch.length > 0 — Indexed or popped from numMatch

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Value Ranges**:
- `total ∈ [0, 0]`

### js/exercise-strategies#formatTotalTime

```pseudocode
FUNCTION formatTotalTime(totalSeconds: object): object
INPUT: totalSeconds
OUTPUT: object

BEGIN
  IF totalSeconds = 0 THEN
  min ← Math.floor(totalSeconds / 60)
  sec ← totalSeconds % 60
  IF min > 0 THEN
  RETURN `${sec}s`
END
```

**Preconditions**:
- `totalSeconds` ≠ null

**Postconditions**:
- result ∈ `object`

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `totalSeconds` remains unchanged

**Refinement Types**:
- `{totalSeconds: object | totalSeconds >= 0 && totalSeconds <= 0}`

### js/exercise-strategies#headerCells

```pseudocode
FUNCTION headerCells(maxSets: object): object
INPUT: maxSets
OUTPUT: object

BEGIN
  html ← ""
  FOR (i = 1; i <= maxSets.warmup; i++) html += `<th>W${i}</th>`
  FOR (i = 1; i <= maxSets.working; i++) html += `<th>${i}</th>`
  RETURN html
END
```

**Preconditions**:
- `maxSets` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `maxSets`: maxSets ≠ null — Dereferenced via maxSets.warmup

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Loop Invariants**:
- i >= 1 && i <= 1
- html = html + `<th>W${i}</th>`;
- i >= 1 && i <= 1
- html = html + `<th>${i}</th>`;

**Value Ranges**:
- `i ∈ [1, 1]`

### js/exercise-strategies#subHeaderRow

```pseudocode
FUNCTION subHeaderRow(): object
OUTPUT: object

BEGIN
  RETURN null
END
```

**Postconditions**:
- result ∈ `object`

### js/exercise-strategies#renderWarmupCell

```pseudocode
FUNCTION renderWarmupCell(set: object): object
INPUT: set
OUTPUT: object

BEGIN
  RETURN set AND set.duration ? `<td class="warmup-set">${escapeHtml(set.duration)}</td>` : EMPTY_CELL
END
```

**Preconditions**:
- `set` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `set`: set ≠ null — Dereferenced via set.duration

**Refinement Types**:
- `{set: object | set && set}`

### js/exercise-strategies#renderWorkingCell

```pseudocode
FUNCTION renderWorkingCell(set: object): object
INPUT: set
OUTPUT: object

BEGIN
  RETURN set AND set.duration ? `<td>${escapeHtml(set.duration)}</td>` : EMPTY_CELL
END
```

**Preconditions**:
- `set` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `set`: set ≠ null — Dereferenced via set.duration

**Refinement Types**:
- `{set: object | set && set}`

### js/exercise-strategies#computeSetVolume

```pseudocode
FUNCTION computeSetVolume(set: object): object
INPUT: set
OUTPUT: object

BEGIN
  RETURN parseDurationToSeconds(set.duration OR "")
END
```

**Preconditions**:
- `set` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `set`: set ≠ null — Dereferenced via set.duration

### js/exercise-strategies#formatAggregate

```pseudocode
FUNCTION formatAggregate(total: object): object
INPUT: total
OUTPUT: object

BEGIN
  RETURN `<td>${formatTotalTime(total)}</td>`
END
```

**Preconditions**:
- `total` ≠ null

**Postconditions**:
- result ∈ `object`

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `total` remains unchanged

### js/exercise-strategies#calcWorkingValue

```pseudocode
FUNCTION calcWorkingValue(sets: object): object
INPUT: sets
OUTPUT: object

BEGIN
  RETURN sets.filter(s → s.setType ≠ "warmup").reduce((sum, s) → sum + parseDurationToSeconds(s.duration OR ""), 0)
END
```

**Preconditions**:
- `sets` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `sets`: sets ≠ null — Dereferenced via sets.filter
- `s`: s ≠ null — Dereferenced via s.setType

### js/exercise-strategies#getExerciseStrategy

```pseudocode
FUNCTION getExerciseStrategy(history: object): object
INPUT: history
OUTPUT: object

BEGIN
  IF history.length = 0 OR history[0].sets.length = 0 THEN
  allTimeBased ← history.every(e → e.sets.every(s → s.duration ≠ undefined))
  IF allTimeBased THEN
  allBodyweight ← history.every(e → e.sets.every(s → s.reps ≠ undefined AND s.load = undefined AND s.duration = undefined))
  IF allBodyweight THEN
  RETURN weightStrategy
END
```

**Preconditions**:
- `history` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `history`: history ≠ null — Dereferenced via history.length
- `sets`: sets ≠ null — Dereferenced via sets.length
- `history`: history.length > 0 — Indexed or popped from history
- `e`: e ≠ null — Dereferenced via e.sets
- `s`: s ≠ null — Dereferenced via s.duration

**Refinement Types**:
- `{history: object | history >= 0 && history <= 0}`

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| no-mutation:js/exercise-strategies#formatTotalTime | invariant | Function js/exercise-strategies#formatTotalTime does not modify heap state: frame conditions confirm preservation |
| determinism:js/exercise-strategies#headerCells | invariant | Function js/exercise-strategies#headerCells is deterministic: same inputs always produce same outputs |
| complexity:js/exercise-strategies#headerCells | structural | Function js/exercise-strategies#headerCells has time complexity O(n) |
| memory:js/exercise-strategies#headerCells | structural | Function js/exercise-strategies#headerCells has linear memory growth |
| postcondition:js/exercise-strategies#headerCells | correctness | Function js/exercise-strategies#headerCells returns the sum of `<th>W${i}</th>`; over the input collection |
| postcondition:js/exercise-strategies#headerCells | correctness | Function js/exercise-strategies#headerCells returns the sum of `<th>${i}</th>`; over the input collection |
| determinism:js/exercise-strategies#subHeaderRow | invariant | Function js/exercise-strategies#subHeaderRow is deterministic: same inputs always produce same outputs |
| complexity:js/exercise-strategies#subHeaderRow | structural | Function js/exercise-strategies#subHeaderRow has time complexity O(1) |
| memory:js/exercise-strategies#subHeaderRow | structural | Function js/exercise-strategies#subHeaderRow has constant memory growth |
| no-mutation:js/exercise-strategies#formatAggregate | invariant | Function js/exercise-strategies#formatAggregate does not modify heap state: frame conditions confirm preservation |

## Dependencies

| Dependency | Relationship |
|------------|-------------|
| `js/utils` | imports |
