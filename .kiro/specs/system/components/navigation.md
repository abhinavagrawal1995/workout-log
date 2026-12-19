# Navigation

> Module: `js/navigation` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Manages page navigation and view switching between public and logged-in states, injecting dev-mode-only UI affordances (dev indicator and cache controls) into the navigation bar for both authenticated and anonymous users.. Design notes: Dev-mode UI (indicator + cache controls) must be injected for both public and logged-in views — the duplicated 'too' comments show these code paths were added separately and can easily drift out of sync.; Cache control injection is idempotent by construction: existing controls are removed before re-insertion, since showPage can run repeatedly over the same DOM.; Dev mode is toggled by appending dev=true to the URL and forcing a page reload, so it is URL-state driven rather than in-memory — any dev-only behavior must survive a full reload.; Cache controls are positioned relative to the logout button, creating an implicit DOM ordering dependency on the logged-in navigation markup.

## Data Structures

### NavigationManager (class)

## Operations

### js/navigation#NavigationManager.constructor

```pseudocode
FUNCTION NavigationManager.constructor(workoutRenderer: object, getUid: object, cacheManager: object): object
INPUT: workoutRenderer, getUid, cacheManager
OUTPUT: object

BEGIN
  workoutRenderer ← workoutRenderer
  getUid ← getUid
  cacheManager ← cacheManager
  setupEventListeners()
END
```

**Preconditions**:
- `workoutRenderer` ≠ null
- `getUid` ≠ null
- `cacheManager` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `workoutRenderer` remains unchanged
- `getUid` remains unchanged
- `cacheManager` remains unchanged

### js/navigation#NavigationManager.setupEventListeners

```pseudocode
FUNCTION NavigationManager.setupEventListeners(): object
OUTPUT: object

BEGIN
  viewHistoryBtn ← document.getElementById('view-history-btn')
  IF viewHistoryBtn THEN
  backBtn ← document.getElementById('back-to-input-btn')
  IF backBtn THEN
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById
- `viewHistoryBtn`: viewHistoryBtn ≠ null — Dereferenced via viewHistoryBtn.onclick
- `backBtn`: backBtn ≠ null — Dereferenced via backBtn.onclick

**Confinement**:
- `onclick (in js/navigation#NavigationManager.setupEventListeners)` — confined
- `onclick (in js/navigation#NavigationManager.setupEventListeners)` — confined

### js/navigation#NavigationManager.showPage

```pseudocode
FUNCTION NavigationManager.showPage(pageId: object): object
INPUT: pageId
OUTPUT: object

BEGIN
  document.querySelectorAll('.page').forEach(page → page.classList.remove('active'))
  document.getElementById(pageId).classList.add('active')
  urlParams ← new URLSearchParams(window.location.search)
  IF pageId = 'output-page' THEN
    IF urlParams.has("uid") THEN
      workoutRenderer.renderHistoryPublic(urlParams.get("uid"))
    ELSE
      workoutRenderer.renderHistory()
      addLoggedInCacheControls()
END
```

**Preconditions**:
- `pageId` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.querySelectorAll
- `page`: page ≠ null — Dereferenced via page.classList
- `classList`: classList ≠ null — Dereferenced via classList.add
- `window`: window ≠ null — Dereferenced via window.location

**Preserves** (not modified):
- `pageId` remains unchanged

**Confinement**:
- `urlParams (in js/navigation#NavigationManager.showPage)` — confined

### js/navigation#NavigationManager.setupPublicView

```pseudocode
FUNCTION NavigationManager.setupPublicView(): object
OUTPUT: object

BEGIN
  publicUrlParams ← new URLSearchParams(window.location.search)
  IF publicUrlParams.has("uid") THEN
    authSection ← document.getElementById('auth-section')
    appSection ← document.getElementById('app-section')
    logoutBtn ← document.getElementById('logout-btn')
    inputPage ← document.getElementById("input-page")
    backBtn ← document.getElementById('back-to-input-btn')
    authSection.style.display ← 'none'
    appSection.style.display ← 'block'
    IF logoutBtn THEN
    IF backBtn THEN
    inputPage.style.display ← 'none'
    addDevModeIndicator()
    addCacheControls(publicUrlParams.get("uid"))
    showPage("output-page")
  ELSE
    addDevModeIndicator()
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `window`: window ≠ null — Dereferenced via window.location
- `document`: document ≠ null — Dereferenced via document.getElementById
- `authSection`: authSection ≠ null — Dereferenced via authSection.style
- `appSection`: appSection ≠ null — Dereferenced via appSection.style
- `logoutBtn`: logoutBtn ≠ null — Dereferenced via logoutBtn.style
- `backBtn`: backBtn ≠ null — Dereferenced via backBtn.style
- `inputPage`: inputPage ≠ null — Dereferenced via inputPage.style

**Confinement**:
- `publicUrlParams (in js/navigation#NavigationManager.setupPublicView)` — confined

### js/navigation#NavigationManager.addDevModeIndicator

```pseudocode
FUNCTION NavigationManager.addDevModeIndicator(): object
OUTPUT: object

BEGIN
  IF NOT cacheManager.isDevMode() THEN
  indicator ← document.createElement('div')
  indicator.className ← 'dev-mode-indicator'
  indicator.innerHTML ← '<i class="bi bi-bug me-1"></i>DEV MODE'
  document.body.appendChild(indicator)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.createElement
- `indicator`: indicator ≠ null — Dereferenced via indicator.className

### js/navigation#NavigationManager.addLoggedInCacheControls

```pseudocode
FUNCTION NavigationManager.addLoggedInCacheControls(): object
OUTPUT: object

BEGIN
  IF NOT cacheManager.isDevMode() THEN
  uid ← getUid()
  IF uid THEN
    addCacheControls(uid)
END
```

**Postconditions**:
- result ∈ `object`

### js/navigation#NavigationManager.addCacheControls

```pseudocode
FUNCTION NavigationManager.addCacheControls(uid: object): object
INPUT: uid
OUTPUT: object

BEGIN
  IF NOT cacheManager.isDevMode() THEN
  navbar ← document.querySelector('.navbar .container')
  IF NOT navbar THEN
  existingControls ← navbar.querySelector('.cache-controls')
  IF existingControls THEN
    existingControls.remove()
  cacheControls ← document.createElement('div')
  cacheControls.className ← 'navbar-nav me-3 cache-controls'
  cacheControls.innerHTML ← `
  logoutBtn ← document.getElementById('logout-btn')
  IF logoutBtn AND logoutBtn.parentNode THEN
    logoutBtn.parentNode.insertBefore(cacheControls, logoutBtn)
  ELSE
    navbar.appendChild(cacheControls)
  document.getElementById('clear-cache-btn').onclick = () →
  document.getElementById('refresh-data-btn').onclick = () →
END
```

**Preconditions**:
- `uid` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.querySelector
- `navbar`: navbar ≠ null — Dereferenced via navbar.querySelector
- `existingControls`: existingControls ≠ null — Dereferenced via existingControls.remove
- `cacheControls`: cacheControls ≠ null — Dereferenced via cacheControls.className
- `logoutBtn`: logoutBtn ≠ null — Dereferenced via logoutBtn.parentNode
- `location`: location ≠ null — Dereferenced via location.reload
- `window`: window ≠ null — Dereferenced via window.location
- `url`: url ≠ null — Dereferenced via url.searchParams

**Preserves** (not modified):
- `uid` remains unchanged

**Confinement**:
- `onclick (in js/navigation#NavigationManager.addCacheControls)` — confined
- `url (in js/navigation#NavigationManager.addCacheControls)` — confined

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| no-mutation:js/navigation#NavigationManager.constructor | invariant | Function js/navigation#NavigationManager.constructor does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/navigation#NavigationManager.showPage | invariant | Function js/navigation#NavigationManager.showPage does not modify heap state: frame conditions confirm preservation |
| no-mutation:js/navigation#NavigationManager.addCacheControls | invariant | Function js/navigation#NavigationManager.addCacheControls does not modify heap state: frame conditions confirm preservation |
