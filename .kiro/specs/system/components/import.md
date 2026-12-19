# Import

> Module: `tools/import` · Group: Tools
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles tools/import functionality

## Operations

### tools/import#firestoreValue

```pseudocode
FUNCTION firestoreValue(val: object): object
INPUT: val
OUTPUT: object

BEGIN
  IF val = null OR val = undefined THEN
  IF typeof val = 'boolean' THEN
  IF typeof val = 'number' THEN
  IF typeof val = 'string' THEN
  IF Array.isArray(val) THEN
  IF typeof val = 'object' THEN
    fields ← {}
    FOR ([k, v] OF Object.entries(val)) fields[k] = firestoreValue(v)
    RETURN { mapValue: { fields } }
  RETURN { stringValue: String(val) }
END
```

**Preconditions**:
- `val` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `val`: val ≠ null — Dereferenced via val.map
- `const`: const.length > 0 — Indexed or popped from const
- `fields`: fields.length > 0 — Indexed or popped from fields

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Loop Invariants**:
- fields: map(key-value-pairs)

**Confinement**:
- `fields (in tools/import#firestoreValue)` — confined
- `fields (in tools/import#firestoreValue)` — confined

### tools/import#httpRequest

```pseudocode
FUNCTION httpRequest(method: object, path: object, body: object): object
INPUT: method, path, body
OUTPUT: object

BEGIN
  RETURN {…}
END
```

**Preconditions**:
- `method` ≠ null
- `path` ≠ null
- `body` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `http`: http ≠ null — Dereferenced via http.request
- `res`: res ≠ null — Dereferenced via res.on
- `req`: req ≠ null — Dereferenced via req.on
- `http`: http.state = open — Resource closed but may not be open

**Ensures**:
- `http`: http.state = closed — Resource closed via return new Promise((resolve, reject) => {
    const options 
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `method` remains unchanged
- `path` remains unchanged
- `body` remains unchanged

**Confinement**:
- `options (in tools/import#httpRequest)` — confined

### tools/import#clearEmulator

```pseudocode
FUNCTION clearEmulator(): object
OUTPUT: object

BEGIN
  LOG('Clearing emulator data...')
  httpRequest(…)
END
```

**Postconditions**:
- result ∈ `object`

### tools/import#importData

```pseudocode
FUNCTION importData(backupPath: object, shouldClear: object, targetUid: object): object
INPUT: backupPath, shouldClear, targetUid
OUTPUT: object

BEGIN
  backup ← JSON.parse(fs.readFileSync(backupPath, 'utf8'))
  IF shouldClear THEN
  basePath ← `/v1/projects/${PROJECT_ID}/databases/(default)/documents`
  totalWorkouts ← 0
  FOR ([uid, userData] OF Object.entries(backup.users))
    destUid ← targetUid OR uid
    FOR (workout OF userData.workouts)
      { id, ...data } ← workout
      fields ← {}
      FOR ([k, v] OF Object.entries(data)) fields[k] = firestoreValue(v)
      docPath ← `${basePath}/users/${destUid}/workouts?documentId=${id}`
      httpRequest('POST', docPath, { fields })
      totalWorkouts++
    LOG(`  ${uid} -> ${destUid}: ${userData.workouts.length} workouts imported`)
  LOG(`\nImported ${totalWorkouts} workouts into emulator`)
END
```

**Preconditions**:
- `backupPath` ≠ null
- `shouldClear` ≠ null
- `targetUid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `fs`: fs ≠ null — Dereferenced via fs.readFileSync
- `backup`: backup ≠ null — Dereferenced via backup.users
- `userData`: userData ≠ null — Dereferenced via userData.workouts
- `const`: const.length > 0 — Indexed or popped from const
- `fields`: fields.length > 0 — Indexed or popped from fields

**Preserves** (not modified):
- `backupPath` remains unchanged
- `shouldClear` remains unchanged
- `targetUid` remains unchanged

**Loop Invariants**:
- fields: map(key-value-pairs)
- totalWorkouts >= 0
- totalWorkouts >= 0
- fields: map(key-value-pairs)
- totalWorkouts = totalWorkouts + 1
- totalWorkouts >= 0
- fields: map(key-value-pairs)
- totalWorkouts = totalWorkouts + 1

**Refinement Types**:
- `{targetUid: object | targetUid || uid}`

**Confinement**:
- `fields (in tools/import#importData)` — confined

### tools/import#main

```pseudocode
FUNCTION main(): object
OUTPUT: object

BEGIN
  args ← process.argv.slice(2)
  shouldClear ← args.includes('--clear')
  backupPath ← args.find((a) → NOT a.startsWith('--'))
  targetUidIndex ← args.indexOf('--target-uid')
  targetUid ← targetUidIndex ≠ -1 ? args[targetUidIndex + 1] : null
  IF NOT backupPath THEN
    LOG_ERROR('Usage: node tools/import.js <backup-file.json> [--clear]')
    process.exit(1)
  IF NOT fs.existsSync(backupPath) THEN
    LOG_ERROR(`File not found: ${backupPath}`)
    process.exit(1)
  LOG(`Importing from: ${backupPath}`)
  importData(backupPath, shouldClear, targetUid)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `process`: process ≠ null — Dereferenced via process.argv
- `args`: args ≠ null — Dereferenced via args.includes
- `a`: a ≠ null — Dereferenced via a.startsWith
- `fs`: fs ≠ null — Dereferenced via fs.existsSync

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| determinism:tools/import#firestoreValue | invariant | Function tools/import#firestoreValue is deterministic: same inputs always produce same outputs |
| memory:tools/import#firestoreValue | structural | Function tools/import#firestoreValue has constant memory growth |
| no-mutation:tools/import#httpRequest | invariant | Function tools/import#httpRequest does not modify heap state: frame conditions confirm preservation |
| no-mutation:tools/import#importData | invariant | Function tools/import#importData does not modify heap state: frame conditions confirm preservation |
| complexity:tools/import#importData | structural | Function tools/import#importData has time complexity O(n^3) |
| memory:tools/import#importData | structural | Function tools/import#importData has quadratic memory growth |
| postcondition:tools/import#importData | correctness | Function tools/import#importData returns the sum of elements over the input collection |
| postcondition:tools/import#importData | correctness | Function tools/import#importData returns the sum of elements over the input collection |
