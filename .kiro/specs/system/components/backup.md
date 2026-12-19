# Backup

> Module: `tools/backup` · Group: Tools
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Exports Firestore user data and their nested workouts subcollections to a local backup file, translating Firestore's typed REST value format into plain JSON.. Design notes: Traverses a two-level hierarchy: iterates all user documents, then fetches each user's workouts subcollection separately, implying per-user request fan-out rather than a single bulk export.

## Operations

### tools/backup#request

```pseudocode
FUNCTION request(url: object): object
INPUT: url
OUTPUT: object

BEGIN
  RETURN {…}
END
```

**Preconditions**:
- `url` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `parsed`: parsed ≠ null — Dereferenced via parsed.hostname
- `mod`: mod ≠ null — Dereferenced via mod.get
- `res`: res ≠ null — Dereferenced via res.on
- `mod`: mod.state = open — Resource closed but may not be open

**Ensures**:
- `mod`: mod.state = closed — Resource closed via return new Promise((resolve, reject) => {
    const mod = us
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `url` remains unchanged

**Confinement**:
- `mod (in tools/backup#request)` — confined

### tools/backup#parseFirestoreValue

```pseudocode
FUNCTION parseFirestoreValue(value: object): object
INPUT: value
OUTPUT: object

BEGIN
  IF value.stringValue ≠ undefined THEN
  IF value.integerValue ≠ undefined THEN
  IF value.doubleValue ≠ undefined THEN
  IF value.booleanValue ≠ undefined THEN
  IF value.timestampValue ≠ undefined THEN
  IF value.nullValue ≠ undefined THEN
  IF value.arrayValue THEN
    RETURN (value.arrayValue.values OR []).map(parseFirestoreValue)
  IF value.mapValue THEN
    RETURN parseFirestoreFields(value.mapValue.fields OR {})
  RETURN value
END
```

**Preconditions**:
- `value` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `value`: value ≠ null — Dereferenced via value.stringValue

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

### tools/backup#parseFirestoreFields

```pseudocode
FUNCTION parseFirestoreFields(fields: object): object
INPUT: fields
OUTPUT: object

BEGIN
  result ← {}
  FOR ([key, value] OF Object.entries(fields))
    result[key] = parseFirestoreValue(value)
  RETURN result
END
```

**Preconditions**:
- `fields` ≠ null

**Postconditions**:
- result ∈ `object`

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `fields` remains unchanged

**Loop Invariants**:
- result: map(key-value-pairs)

### tools/backup#listDocuments

```pseudocode
FUNCTION listDocuments(basePath: object, useEmulator: object): object
INPUT: basePath, useEmulator
OUTPUT: object

BEGIN
  host ← {…}
  allDocs ← []
  pageToken ← ''
    DO
      sep ← basePath.includes('?') ? '&' : '?'
      url ← `${host}/${basePath}${sep}pageSize=100${pageToken ? '&pageToken=' + pageToken : ''}`
      data ← request(url, useEmulator)
      IF data.documents THEN
      pageToken ← data.nextPageToken OR ''
    RETURN allDocs
    IF e.message.includes('404') THEN
    throw e
END
```

**Preconditions**:
- `basePath` ≠ null
- `useEmulator` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `basePath`: basePath ≠ null — Dereferenced via basePath.includes
- `data`: data ≠ null — Dereferenced via data.documents
- `e`: e ≠ null — Dereferenced via e.message

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `useEmulator` remains unchanged

### tools/backup#exportData

```pseudocode
FUNCTION exportData(useEmulator: object, filterUid: object): object
INPUT: useEmulator, filterUid
OUTPUT: object

BEGIN
  projectPath ← `projects/${PROJECT_ID}/databases/(default)/documents`
  users ← listDocuments(`${projectPath}/users`, useEmulator)
  backup ← { exportDate: new Date().toISOString(), users: {} }
  FOR (userDoc OF users)
    uid ← userDoc.name.split('/').pop()
    IF filterUid AND uid ≠ filterUid THEN
    workouts ← listDocuments(`${projectPath}/users/${uid}/workouts`, useEmulator)
    backup.users[uid] =
    LOG(`  ${uid}: ${workouts.length} workouts`)
  RETURN backup
END
```

**Preconditions**:
- `useEmulator` ≠ null
- `filterUid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `userDoc`: userDoc ≠ null — Dereferenced via userDoc.name
- `workouts`: workouts ≠ null — Dereferenced via workouts.map
- `doc`: doc ≠ null — Dereferenced via doc.name

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `useEmulator` remains unchanged
- `filterUid` remains unchanged

**Loop Invariants**:
- users: map(key-value-pairs)

### tools/backup#main

```pseudocode
FUNCTION main(): object
OUTPUT: object

BEGIN
  args ← process.argv.slice(2)
  useEmulator ← args.includes('--emulator')
  uidIndex ← args.indexOf('--uid')
  filterUid ← uidIndex ≠ -1 ? args[uidIndex + 1] : null
  source ← useEmulator ? 'emulator' : 'production'
  LOG(`Exporting from ${source}...`)
  IF NOT useEmulator THEN
    LOG('Note: Production export requires Firestore to have public read rules or use a service account.')
    LOG('For authenticated export, use the Firebase console export or add --emulator for local data.\n')
  backup ← exportData(useEmulator, filterUid)
  userCount ← Object.keys(backup.users).length
  workoutCount ← Object.values(backup.users).reduce((sum, u) → sum + u.workouts.length, 0)
  backupDir ← path.join(__dirname, '..', 'backups')
  fs.mkdirSync(backupDir, { recursive: true })
  timestamp ← new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  filename ← `workout-backup-${timestamp}.json`
  filepath ← path.join(backupDir, filename)
  fs.writeFileSync(filepath, JSON.stringify(backup, null, 2))
  LOG(`\nExported ${workoutCount} workouts from ${userCount} user(s)`)
  LOG(`Saved to: ${filepath}`)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `process`: process ≠ null — Dereferenced via process.argv
- `args`: args ≠ null — Dereferenced via args.includes
- `backup`: backup ≠ null — Dereferenced via backup.users
- `u`: u ≠ null — Dereferenced via u.workouts
- `path`: path ≠ null — Dereferenced via path.join
- `fs`: fs ≠ null — Dereferenced via fs.mkdirSync

**Confinement**:
- `timestamp (in tools/backup#main)` — confined

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| no-mutation:tools/backup#request | invariant | Function tools/backup#request does not modify heap state: frame conditions confirm preservation |
| determinism:tools/backup#parseFirestoreFields | invariant | Function tools/backup#parseFirestoreFields is deterministic: same inputs always produce same outputs |
| no-mutation:tools/backup#parseFirestoreFields | invariant | Function tools/backup#parseFirestoreFields does not modify heap state: frame conditions confirm preservation |
| memory:tools/backup#parseFirestoreFields | structural | Function tools/backup#parseFirestoreFields has constant memory growth |
| no-mutation:tools/backup#listDocuments | invariant | Function tools/backup#listDocuments does not modify heap state: frame conditions confirm preservation |
| memory:tools/backup#listDocuments | structural | Function tools/backup#listDocuments has constant memory growth |
| no-mutation:tools/backup#exportData | invariant | Function tools/backup#exportData does not modify heap state: frame conditions confirm preservation |
| memory:tools/backup#exportData | structural | Function tools/backup#exportData has constant memory growth |
