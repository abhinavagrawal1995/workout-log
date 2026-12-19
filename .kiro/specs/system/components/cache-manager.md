# Cache-manager

> Module: `js/cache-manager` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Manages localStorage-backed caching of workout data — key derivation, validity checks, reads, writes, invalidation, and cache introspection — treating the cache as a best-effort optimization that degrades gracefully when storage is full or unavailable.. Design notes: Cache writes are non-critical: storage failures (quota exceeded, localStorage disabled/private browsing) are swallowed so the app continues functioning without caching rather than surfacing an error.; A dev-mode check (isDevMode) gates caching behavior, implying caching is intentionally bypassed or relaxed during development to avoid stale data.

## Data Structures

### CacheManager (class)

## Operations

### js/cache-manager#CacheManager.constructor

```pseudocode
FUNCTION CacheManager.constructor(): object
OUTPUT: object

BEGIN
  CACHE_PREFIX ← 'workout_cache_'
  CACHE_DURATION ← 24 * 60 * 60 * 1000
END
```

**Postconditions**:
- result ∈ `object`

**Value Ranges**:
- `CACHE_DURATION ∈ [24, 24]`

### js/cache-manager#CacheManager.isDevMode

```pseudocode
FUNCTION CacheManager.isDevMode(): object
OUTPUT: object

BEGIN
  RETURN new URLSearchParams(window.location.search).get('dev') = 'true'
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `window`: window ≠ null — Dereferenced via window.location

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

### js/cache-manager#CacheManager.getCacheKey

```pseudocode
FUNCTION CacheManager.getCacheKey(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
  RETURN `${this.CACHE_PREFIX}${uid}`
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `uid` remains unchanged

### js/cache-manager#CacheManager.hasValidCache

```pseudocode
FUNCTION CacheManager.hasValidCache(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
  IF isDevMode() THEN
    cached ← localStorage.getItem(getCacheKey(uid))
    IF NOT cached THEN
    { timestamp } ← JSON.parse(cached)
    IF (Date.now() - timestamp) >= CACHE_DURATION THEN
      clearCache(uid)
      RETURN false
    RETURN true
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `localStorage`: localStorage ≠ null — Dereferenced via localStorage.getItem

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `uid` remains unchanged

### js/cache-manager#CacheManager.getCachedData

```pseudocode
FUNCTION CacheManager.getCachedData(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
  IF isDevMode() THEN
    cached ← localStorage.getItem(getCacheKey(uid))
    IF NOT cached THEN
    RETURN JSON.parse(cached).data
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `localStorage`: localStorage ≠ null — Dereferenced via localStorage.getItem

**Preserves** (not modified):
- `uid` remains unchanged

### js/cache-manager#CacheManager.setCachedData

```pseudocode
FUNCTION CacheManager.setCachedData(uid: object, workouts: object): object
INPUT: uid, workouts
OUTPUT: object

BEGIN
  IF isDevMode() THEN
    localStorage.setItem(…)
END
```

**Preconditions**:
- `uid` ≠ null
- `workouts` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `localStorage`: localStorage ≠ null — Dereferenced via localStorage.setItem

**Preserves** (not modified):
- `uid` remains unchanged
- `workouts` remains unchanged

### js/cache-manager#CacheManager.clearCache

```pseudocode
FUNCTION CacheManager.clearCache(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
    localStorage.removeItem(getCacheKey(uid))
    LOG_ERROR('Error clearing cache:', error)
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `localStorage`: localStorage ≠ null — Dereferenced via localStorage.removeItem

**Preserves** (not modified):
- `uid` remains unchanged

### js/cache-manager#CacheManager.getCacheInfo

```pseudocode
FUNCTION CacheManager.getCacheInfo(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
    cached ← localStorage.getItem(getCacheKey(uid))
    IF NOT cached THEN
    { timestamp, data } ← JSON.parse(cached)
    age ← Date.now() - timestamp
    RETURN {…}
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `localStorage`: localStorage ≠ null — Dereferenced via localStorage.getItem
- `data`: data ≠ null — Dereferenced via data.length
- `error`: error ≠ null — Dereferenced via error.message

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

**Preserves** (not modified):
- `uid` remains unchanged

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| determinism:js/cache-manager#CacheManager.constructor | invariant | Function js/cache-manager#CacheManager.constructor is deterministic: same inputs always produce same outputs |
| complexity:js/cache-manager#CacheManager.constructor | structural | Function js/cache-manager#CacheManager.constructor has time complexity O(1) |
| memory:js/cache-manager#CacheManager.constructor | structural | Function js/cache-manager#CacheManager.constructor has constant memory growth |
| determinism:js/cache-manager#CacheManager.getCacheKey | invariant | Function js/cache-manager#CacheManager.getCacheKey is deterministic: same inputs always produce same outputs |
| no-mutation:js/cache-manager#CacheManager.getCacheKey | invariant | Function js/cache-manager#CacheManager.getCacheKey does not modify heap state: frame conditions confirm preservation |
| complexity:js/cache-manager#CacheManager.getCacheKey | structural | Function js/cache-manager#CacheManager.getCacheKey has time complexity O(1) |
| memory:js/cache-manager#CacheManager.getCacheKey | structural | Function js/cache-manager#CacheManager.getCacheKey has constant memory growth |
| no-mutation:js/cache-manager#CacheManager.hasValidCache | invariant | Function js/cache-manager#CacheManager.hasValidCache does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/cache-manager#CacheManager.getCachedData | invariant | Function js/cache-manager#CacheManager.getCachedData does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/cache-manager#CacheManager.setCachedData | invariant | Function js/cache-manager#CacheManager.setCachedData does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/cache-manager#CacheManager.clearCache | invariant | Function js/cache-manager#CacheManager.clearCache does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/cache-manager#CacheManager.getCacheInfo | invariant | Function js/cache-manager#CacheManager.getCacheInfo does not modify heap state: frame conditions confirm preservation |
