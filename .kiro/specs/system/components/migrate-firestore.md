# Migrate-firestore

> Module: `tools/migrate-firestore` · Group: Tools
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

One-off migration script that upgrades existing Firestore workout documents to the current schema by renaming legacy fields (type → routineName, isWarmup → setType) and backfilling newly required fields like source when absent.. Design notes: Migration is field-level and additive-safe: missing fields (e.g. source) are backfilled with defaults rather than failing, implying the script must tolerate documents written by multiple prior schema versions.; Nested set records are migrated alongside their parent document — the boolean isWarmup is widened into an enumerated setType, so the transform is lossy in one direction and not idempotently reversible.; Renames rather than dual-writes suggest a hard cutover: application code is expected to read only the new field names after this tool runs, so ordering relative to deploy matters.

## Operations

### tools/migrate-firestore#run

```pseudocode
FUNCTION run(): object
OUTPUT: object

BEGIN
  res ← {…}
  body ← res.json()
  docs ← body.documents OR []
  LOG(`Found ${docs.length} workouts to check`)
  migrated ← 0
  FOR (doc OF docs)
    fields ← doc.fields
    changed ← false
    IF fields.type AND NOT fields.routineName THEN
      fields.routineName ← fields.type
      delete fields.type
      changed ← true
    IF NOT fields.source THEN
      fields.source ← { stringValue: "paste" }
      changed ← true
    IF fields.exercises AND fields.exercises.arrayValue THEN
      FOR (ex OF fields.exercises.arrayValue.values OR [])
        exFields ← ex.mapValue.fields
        IF exFields.sets AND exFields.sets.arrayValue THEN
          FOR (set OF exFields.sets.arrayValue.values OR [])
            sf ← set.mapValue.fields
            IF sf.isWarmup ≠ undefined AND sf.setType = undefined THEN
              isWarmup ← sf.isWarmup.booleanValue
              sf.setType ← { stringValue: isWarmup ? "warmup" : "normal" }
              delete sf.isWarmup
              changed ← true
    IF changed THEN
      patchRes ← {…}
      IF patchRes.ok THEN
  LOG(`Migrated ${migrated} of ${docs.length} workouts`)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `res`: res ≠ null — Dereferenced via res.json
- `body`: body ≠ null — Dereferenced via body.documents
- `doc`: doc ≠ null — Dereferenced via doc.fields
- `fields`: fields ≠ null — Dereferenced via fields.type
- `arrayValue`: arrayValue ≠ null — Dereferenced via arrayValue.values
- `ex`: ex ≠ null — Dereferenced via ex.mapValue
- `exFields`: exFields ≠ null — Dereferenced via exFields.sets
- `set`: set ≠ null — Dereferenced via set.mapValue
- `sf`: sf ≠ null — Dereferenced via sf.isWarmup
- `patchRes`: patchRes ≠ null — Dereferenced via patchRes.ok

**Loop Invariants**:
- migrated >= 0
- migrated >= 0
- migrated >= 0
- migrated = migrated + 1
- migrated = migrated + 1

**Confinement**:
- `source (in tools/migrate-firestore#run)` — confined
- `source (in tools/migrate-firestore#run)` — confined
- `exFields (in tools/migrate-firestore#run)` — confined
- `sf (in tools/migrate-firestore#run)` — confined
- `isWarmup (in tools/migrate-firestore#run)` — confined
- `setType (in tools/migrate-firestore#run)` — confined

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| complexity:tools/migrate-firestore#run | structural | Function tools/migrate-firestore#run has time complexity O(n^3) |
| memory:tools/migrate-firestore#run | structural | Function tools/migrate-firestore#run has quadratic memory growth |
| postcondition:tools/migrate-firestore#run | correctness | Function tools/migrate-firestore#run returns the sum of elements over the input collection |
| postcondition:tools/migrate-firestore#run | correctness | Function tools/migrate-firestore#run returns the sum of elements over the input collection |
