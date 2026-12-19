# Sharing

> Module: `js/sharing` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles js/sharing functionality

## Data Structures

### SharingManager (class)

## Operations

### js/sharing#SharingManager.constructor

```pseudocode
FUNCTION SharingManager.constructor(dataProvider: object): object
INPUT: dataProvider
OUTPUT: object

BEGIN
  dataProvider ← dataProvider
  shareLinkDiv ← document.getElementById('share-link')
  setupEventListeners()
END
```

**Preconditions**:
- `dataProvider` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById

**Preserves** (not modified):
- `dataProvider` remains unchanged

### js/sharing#SharingManager.setupEventListeners

```pseudocode
FUNCTION SharingManager.setupEventListeners(): object
OUTPUT: object

BEGIN
  shareBtn ← document.getElementById('share-btn')
  IF shareBtn THEN
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById
- `shareBtn`: shareBtn ≠ null — Dereferenced via shareBtn.onclick

**Confinement**:
- `onclick (in js/sharing#SharingManager.setupEventListeners)` — confined

### js/sharing#SharingManager.generateShareableLink

```pseudocode
FUNCTION SharingManager.generateShareableLink(): object
OUTPUT: object

BEGIN
    uid ← dataProvider.getUserId()
    IF NOT uid THEN
    dataProvider.createShareLink()
    shareUrl ← `${window.location.origin}${window.location.pathname}?uid=${uid}`
    shareLinkDiv.innerHTML ← `
    LOG_ERROR('Error generating shareable link:', error)
    shareLinkDiv.innerHTML ← '<div class="alert alert-danger">Error generating link. Please try again.</div>'
END
```

**Postconditions**:
- result ∈ `object`

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| no-mutation:js/sharing#SharingManager.constructor | invariant | Function js/sharing#SharingManager.constructor does not modify heap state: frame conditions confirm preservation |
