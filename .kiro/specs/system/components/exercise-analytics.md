# Exercise-analytics

> Module: `js/exercise-analytics` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Computes per-exercise workout analytics — max sets, personal-record entries, and trend visualization HTML — excluding PR detection for time-based exercises where records aren't meaningful.. Design notes: PR detection is intentionally scoped to load/rep-based exercises; time-based exercises are skipped because duration alone doesn't imply a comparable record, so callers should not expect PR entries for them.; Exercise type is a branching concern within analytics, implying the component must inspect exercise metadata (not just set data) to decide which metrics apply.

## Operations

### js/exercise-analytics#calculateMaxSets

```pseudocode
FUNCTION calculateMaxSets(history: object): object
INPUT: history
OUTPUT: object

BEGIN
  maxWarmup ← 0
  maxWorking ← 0
  FOR (entry OF history)
    warmup ← 0
    working ← 0
    FOR (set OF entry.sets)
      IF set.setType = "warmup" THEN
    maxWarmup ← Math.max(maxWarmup, warmup)
    maxWorking ← Math.max(maxWorking, working)
  RETURN { warmup: maxWarmup, working: maxWorking }
END
```

**Preconditions**:
- `history` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `entry`: entry ≠ null — Dereferenced via entry.sets
- `set`: set ≠ null — Dereferenced via set.setType

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `history` remains unchanged

**Loop Invariants**:
- warmup >= 0
- working >= 0 && working <= 0
- warmup = warmup + 1
- maxWarmup >= 0 && maxWarmup <= 0 && maxWorking >= 0 && maxWorking <= 0
- maxWorking >= 0 && maxWorking <= 0
- maxWarmup >= 0 && maxWarmup <= 0
- warmup >= 0
- working >= 0 && working <= 0
- maxWorking = max(maxWorking, working)
- maxWarmup = max(maxWarmup, warmup)
- warmup = warmup + 1

**Value Ranges**:
- `maxWarmup ∈ [0, 0]`
- `maxWorking ∈ [0, 0]`
- `working ∈ [0, 0]`

### js/exercise-analytics#findPREntries

```pseudocode
FUNCTION findPREntries(history: object, allHistory: object, strategy: object): object
INPUT: history, allHistory, strategy
OUTPUT: object

BEGIN
  prEntries ← new Set()
  IF strategy.aggregateLabel = "Total Time" THEN
  values ← new Map()
  best ← 0
  FOR (entry OF allHistory)
    val ← strategy.calcWorkingValue(entry.sets)
    values.set(entry, val)
    IF val > best THEN
  IF best = 0 THEN
  history.forEach(…)
  RETURN prEntries
END
```

**Preconditions**:
- `history` ≠ null
- `allHistory` ≠ null
- `strategy` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `strategy`: strategy ≠ null — Dereferenced via strategy.aggregateLabel
- `entry`: entry ≠ null — Dereferenced via entry.sets
- `history`: history ≠ null — Dereferenced via history.forEach

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `allHistory` remains unchanged

**Confinement**:
- `values (in js/exercise-analytics#findPREntries)` — confined

### js/exercise-analytics#getTrendHtml

```pseudocode
FUNCTION getTrendHtml(history: object, strategy: object): object
INPUT: history, strategy
OUTPUT: object

BEGIN
  IF history.length < 2 THEN
  latest ← strategy.calcWorkingValue(history[0].sets)
  previous ← strategy.calcWorkingValue(history[1].sets)
  IF previous <= 0 THEN
  pct ← Math.round(((latest - previous) / previous) * 100)
  IF pct > 0 THEN
  IF pct < 0 THEN
  RETURN ` <span class="trend-flat" title="Same as last">→</span>`
END
```

**Preconditions**:
- `history` ≠ null
- `strategy` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `history`: history ≠ null — Dereferenced via history.length
- `strategy`: strategy ≠ null — Dereferenced via strategy.calcWorkingValue
- `history`: history.length > 0 — Indexed or popped from history

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Refinement Types**:
- `{history: object | history <= 1}`

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| determinism:js/exercise-analytics#calculateMaxSets | invariant | Function js/exercise-analytics#calculateMaxSets is deterministic: same inputs always produce same outputs |
| no-mutation:js/exercise-analytics#calculateMaxSets | invariant | Function js/exercise-analytics#calculateMaxSets does not modify heap state: frame conditions confirm preservation |
| complexity:js/exercise-analytics#calculateMaxSets | structural | Function js/exercise-analytics#calculateMaxSets has time complexity O(n^2) |
| memory:js/exercise-analytics#calculateMaxSets | structural | Function js/exercise-analytics#calculateMaxSets has quadratic memory growth |
| postcondition:js/exercise-analytics#calculateMaxSets | correctness | Function js/exercise-analytics#calculateMaxSets returns the sum of elements over the input collection |
| postcondition:js/exercise-analytics#calculateMaxSets | correctness | Function js/exercise-analytics#calculateMaxSets returns the maximum value of working in the input |
| postcondition:js/exercise-analytics#calculateMaxSets | correctness | Function js/exercise-analytics#calculateMaxSets returns the maximum value of warmup in the input |
| postcondition:js/exercise-analytics#calculateMaxSets | correctness | Function js/exercise-analytics#calculateMaxSets returns the sum of elements over the input collection |
| no-mutation:js/exercise-analytics#findPREntries | invariant | Function js/exercise-analytics#findPREntries does not modify heap state: frame conditions confirm preservation |
| memory:js/exercise-analytics#findPREntries | structural | Function js/exercise-analytics#findPREntries has constant memory growth |
| determinism:js/exercise-analytics#getTrendHtml | invariant | Function js/exercise-analytics#getTrendHtml is deterministic: same inputs always produce same outputs |
| complexity:js/exercise-analytics#getTrendHtml | structural | Function js/exercise-analytics#getTrendHtml has time complexity O(1) |
| memory:js/exercise-analytics#getTrendHtml | structural | Function js/exercise-analytics#getTrendHtml has constant memory growth |
