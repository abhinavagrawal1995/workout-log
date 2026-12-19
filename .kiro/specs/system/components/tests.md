# Tests

> Module: `js/tests` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Dependency-free inline test runner that validates workout log parsing, warmup detection, HTML escaping, exercise strategy selection, and date formatting against real Hevy paste formats.. Design notes: Parser and getExerciseStrategy logic are duplicated (inlined) in the test file because ES modules can't be imported in Node without --experimental-vm-modules — these copies must be kept in sync with the real source.; Warmup detection is tested against both `[Warm-up]` and the newer hyphen-less `[Warmup]` tag (current Hevy format as of May 2026), with case variations, varying tag position in the line, and verification that the tag is stripped from parsed data.; Fixtures mirror real Hevy paste output and deliberately cover parsing edge cases: exercise titles with and without parentheses, bodyweight and duration-based sets, decimal and high weights, multi-exercise logs with mixed warmup presence, and error cases.

## Operations

### js/tests#assert

```pseudocode
FUNCTION assert(condition: object, msg: object): object
INPUT: condition, msg
OUTPUT: object

BEGIN
  IF condition THEN
    passed++
  ELSE
    failed++
    LOG_ERROR(`  FAIL: ${msg}`)
END
```

**Preconditions**:
- `condition` ≠ null
- `msg` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `condition` remains unchanged
- `msg` remains unchanged

### js/tests#section

```pseudocode
FUNCTION section(name: object): object
INPUT: name
OUTPUT: object

BEGIN
  LOG(`\n${name}`)
END
```

**Preconditions**:
- `name` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `name` remains unchanged

### js/tests#parseLogText

```pseudocode
FUNCTION parseLogText(text: object): object
INPUT: text
OUTPUT: object

BEGIN
  lines ← text.split('\n').map(l → l.trim()).filter(Boolean)
  workout ← { routineName: "", date: "", exercises: [], source: "paste" }
  currentExercise ← null
  state ← "FIND_ROUTINE"
  FOR (line OF lines)
    IF state = "FIND_ROUTINE" THEN
      workout.routineName ← line
      state ← "FIND_DATE"
      CONTINUE
    IF state = "FIND_DATE" THEN
      match ← line.match(/^(.*?)\s+at\s+.*$/i)
      IF match THEN
        workout.date ← match[1]
        state ← "PARSE_EXERCISES"
        CONTINUE
      IF /(?:january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[\/\-]\d{1,2})/i.test(line) THEN
        workout.date ← line
        state ← "PARSE_EXERCISES"
        CONTINUE
    IF state = "PARSE_EXERCISES" THEN
      exerciseMatch ← line.match(/^([A-Za-z0-9\s'\-]+?)(?:\s*\((.*?)\))?$/)
      IF exerciseMatch THEN
        IF currentExercise THEN
        currentExercise ← { name: exerciseMatch[1].trim(), details: exerciseMatch[2] OR "", sets: [] }
        CONTINUE
      setMatch ← line.match(/^Set \d+:\s*(.*)$/)
      IF setMatch AND currentExercise THEN
        setData ← setMatch[1]
        set ← { setType: /\[warm-?up\]/i.test(setData) ? "warmup" : "normal" }
        cleanData ← setData.replace(/\s*\[warm-?up\]\s*/i, '').trim()
        weightRepsMatch ← cleanData.match(/(\d+\.?\d*)\s*(?:lbs|kg)?\s*x\s*(\d+)/i)
        IF weightRepsMatch THEN
          set.load ← parseFloat(weightRepsMatch[1])
          set.reps ← parseInt(weightRepsMatch[2])
        ELSE
          bodyweightRepsMatch ← cleanData.match(/^(\d+)\s*(?:reps?)?$/i)
          IF bodyweightRepsMatch THEN
            set.reps ← parseInt(bodyweightRepsMatch[1])
          ELSE
            set.duration ← cleanData
        currentExercise.sets.push(set)
  IF currentExercise THEN
  IF NOT workout.routineName THEN
  IF NOT workout.date THEN
  IF workout.exercises.length = 0 THEN
  RETURN workout
END
```

**Preconditions**:
- `text` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `text`: text ≠ null — Dereferenced via text.split
- `l`: l ≠ null — Dereferenced via l.trim
- `line`: line ≠ null — Dereferenced via line.match
- `i`: i ≠ null — Dereferenced via i.test
- `match`: match.length > 0 — Indexed or popped from match
- `cleanData`: cleanData ≠ null — Dereferenced via cleanData.match
- `set`: set ≠ null — Dereferenced via set.load
- `currentExercise`: currentExercise ≠ null — Dereferenced via currentExercise.sets
- `exerciseMatch`: exerciseMatch.length > 0 — Indexed or popped from exerciseMatch
- `setMatch`: setMatch.length > 0 — Indexed or popped from setMatch
- `weightRepsMatch`: weightRepsMatch.length > 0 — Indexed or popped from weightRepsMatch
- `bodyweightRepsMatch`: bodyweightRepsMatch.length > 0 — Indexed or popped from bodyweightRepsMatch
- `setData`: setData ≠ null — Dereferenced via setData.replace

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

### js/tests#escapeHtml

```pseudocode
FUNCTION escapeHtml(str: object): object
INPUT: str
OUTPUT: object

BEGIN
  IF typeof str ≠ "string" THEN
  RETURN str.replace(ESCAPE_RE, (ch) → ESCAPE_MAP[ch])
END
```

**Preconditions**:
- `str` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `str`: str ≠ null — Dereferenced via str.replace

### js/tests#getExerciseStrategy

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
  RETURN "weight"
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

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Refinement Types**:
- `{history: object | history >= 0 && history <= 0}`

### js/tests#formatShortDate

```pseudocode
FUNCTION formatShortDate(dateStr: object): object
INPUT: dateStr
OUTPUT: object

BEGIN
  match ← dateStr.match(/([A-Z][a-z]{2})\s+(\d{1,2})/)
  IF match THEN
  RETURN dateStr
END
```

**Preconditions**:
- `dateStr` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `dateStr`: dateStr ≠ null — Dereferenced via dateStr.match
- `match`: match.length > 0 — Indexed or popped from match

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

### js/tests#validateWorkout

```pseudocode
FUNCTION validateWorkout(workout: object): object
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

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| no-mutation:js/tests#assert | invariant | Function js/tests#assert does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/tests#section | invariant | Function js/tests#section does not modify heap state: frame conditions confirm preservation |
| memory:js/tests#parseLogText | structural | Function js/tests#parseLogText has constant memory growth |
| determinism:js/tests#formatShortDate | invariant | Function js/tests#formatShortDate is deterministic: same inputs always produce same outputs |
| complexity:js/tests#formatShortDate | structural | Function js/tests#formatShortDate has time complexity O(1) |
| memory:js/tests#formatShortDate | structural | Function js/tests#formatShortDate has constant memory growth |
| determinism:js/tests#validateWorkout | invariant | Function js/tests#validateWorkout is deterministic: same inputs always produce same outputs |
| memory:js/tests#validateWorkout | structural | Function js/tests#validateWorkout has constant memory growth |
