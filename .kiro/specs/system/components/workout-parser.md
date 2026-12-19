# Workout-parser

> Module: `js/workout-parser` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Parses free-form workout log text into structured data, inferring the routine name from the first non-empty line, the date via pattern heuristics, and per-set entries in either weighted (weight x reps) or bodyweight (reps-only) formats.. Design notes: Positional convention: the first non-empty line is treated as the routine name, so the parser depends on input ordering rather than explicit labels.; Date extraction is heuristic and layered — a fallback scans for lines resembling dates (month names or digit/comma patterns), implying the primary detection path is not guaranteed to match.; Set lines are matched against multiple format variants in priority order (weighted before bodyweight), tolerating optional units and bare rep counts like "15".

## Data Structures

### WorkoutParser (class)

## Operations

### js/workout-parser#WorkoutParser.parseLogText

```pseudocode
FUNCTION WorkoutParser.parseLogText(text: object): object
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
        currentExercise ← {…}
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
    throw new Error("Could not find routine name (expected as first line)")
  IF NOT workout.date THEN
    throw new Error("Could not find workout date (expected line with 'at' or a recognizable date format)")
  IF workout.exercises.length = 0 THEN
    throw new Error("No exercises found (expected exercise names followed by 'Set N:' lines)")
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
- `e`: e ≠ null — Dereferenced via e.g
- `cleanData`: cleanData ≠ null — Dereferenced via cleanData.match
- `set`: set ≠ null — Dereferenced via set.load
- `currentExercise`: currentExercise ≠ null — Dereferenced via currentExercise.sets
- `exerciseMatch`: exerciseMatch.length > 0 — Indexed or popped from exerciseMatch
- `setMatch`: setMatch.length > 0 — Indexed or popped from setMatch
- `weightRepsMatch`: weightRepsMatch.length > 0 — Indexed or popped from weightRepsMatch
- `bodyweightRepsMatch`: bodyweightRepsMatch.length > 0 — Indexed or popped from bodyweightRepsMatch
- `setData`: setData ≠ null — Dereferenced via setData.replace

**Ensures**:
- `error`: throws Error — Explicit throw/raise
- `return`: return ≠ null — Returns known non-null value

**Error Conditions**:
- throws `Could not find routine name (expected as first line)`

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| memory:js/workout-parser#WorkoutParser.parseLogText | structural | Function js/workout-parser#WorkoutParser.parseLogText has constant memory growth |
