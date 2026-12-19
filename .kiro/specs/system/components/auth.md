# Auth

> Module: `js/auth` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles js/auth functionality

## Data Structures

### AuthManager (class)

## Operations

### js/auth#AuthManager.constructor

```pseudocode
FUNCTION AuthManager.constructor(): object
OUTPUT: object

BEGIN
  authSection ← document.getElementById('auth-section')
  appSection ← document.getElementById('app-section')
  errorEl ← document.getElementById('auth-error')
  loginBtn ← document.getElementById('login-btn')
  signupBtn ← document.getElementById('signup-btn')
  setupEventListeners()
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById

### js/auth#AuthManager.setupEventListeners

```pseudocode
FUNCTION AuthManager.setupEventListeners(): object
OUTPUT: object

BEGIN
  IF loginBtn THEN
  IF signupBtn THEN
  logoutBtn ← document.getElementById('logout-btn')
  IF logoutBtn THEN
  passwordField ← document.getElementById('password')
  IF passwordField THEN
    passwordField.addEventListener(…)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById
- `logoutBtn`: logoutBtn ≠ null — Dereferenced via logoutBtn.onclick
- `passwordField`: passwordField ≠ null — Dereferenced via passwordField.addEventListener
- `e`: e ≠ null — Dereferenced via e.key

**Confinement**:
- `onclick (in js/auth#AuthManager.setupEventListeners)` — confined
- `onclick (in js/auth#AuthManager.setupEventListeners)` — confined
- `onclick (in js/auth#AuthManager.setupEventListeners)` — confined

### js/auth#AuthManager.clearError

```pseudocode
FUNCTION AuthManager.clearError(): object
OUTPUT: object

BEGIN
  errorEl.textContent ← ''
  errorEl.classList.add('d-none')
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `classList`: classList ≠ null — Dereferenced via classList.add

### js/auth#AuthManager.showError

```pseudocode
FUNCTION AuthManager.showError(err: object): object
INPUT: err
OUTPUT: object

BEGIN
  code ← err.code OR ''
  errorEl.textContent ← AUTH_ERRORS[code] OR 'Something went wrong. Please try again.'
  errorEl.classList.remove('d-none')
END
```

**Preconditions**:
- `err` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `err`: err ≠ null — Dereferenced via err.code
- `classList`: classList ≠ null — Dereferenced via classList.remove

### js/auth#AuthManager.setLoading

```pseudocode
FUNCTION AuthManager.setLoading(loading: object): object
INPUT: loading
OUTPUT: object

BEGIN
  loginBtn.disabled ← loading
  signupBtn.disabled ← loading
  loginBtn.innerHTML ← loading
END
```

**Preconditions**:
- `loading` ≠ null

**Postconditions**:
- result ∈ `object`

**Preserves** (not modified):
- `loading` remains unchanged

### js/auth#AuthManager.#validate

```pseudocode
FUNCTION AuthManager.#validate(): object
OUTPUT: object

BEGIN
  email ← document.getElementById('email').value.trim()
  password ← document.getElementById('password').value
  clearError()
  IF NOT email THEN
    errorEl.textContent ← 'Please enter your email address.'
    errorEl.classList.remove('d-none')
    RETURN null
  IF !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) THEN
    errorEl.textContent ← 'Please enter a valid email address.'
    errorEl.classList.remove('d-none')
    RETURN null
  IF NOT password THEN
    errorEl.textContent ← 'Please enter your password.'
    errorEl.classList.remove('d-none')
    RETURN null
  IF password.length < 6 THEN
    errorEl.textContent ← 'Password must be at least 6 characters.'
    errorEl.classList.remove('d-none')
    RETURN null
  RETURN { email, password }
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `document`: document ≠ null — Dereferenced via document.getElementById
- `value`: value ≠ null — Dereferenced via value.trim
- `classList`: classList ≠ null — Dereferenced via classList.remove
- `password`: password ≠ null — Dereferenced via password.length

**Ensures**:
- `return`: return ≠ null — Returns known non-null value

### js/auth#AuthManager.signup

```pseudocode
FUNCTION AuthManager.signup(): object
OUTPUT: object

BEGIN
  creds ← #validate()
  IF NOT creds THEN
  setLoading(true)
    createUserWithEmailAndPassword(auth, creds.email, creds.password)
    showError(err)
    setLoading(false)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `creds`: creds ≠ null — Dereferenced via creds.email

### js/auth#AuthManager.login

```pseudocode
FUNCTION AuthManager.login(): object
OUTPUT: object

BEGIN
  creds ← #validate()
  IF NOT creds THEN
  setLoading(true)
    signInWithEmailAndPassword(auth, creds.email, creds.password)
    showError(err)
    setLoading(false)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `creds`: creds ≠ null — Dereferenced via creds.email

### js/auth#AuthManager.logout

```pseudocode
FUNCTION AuthManager.logout(): object
OUTPUT: object

BEGIN
  signOut(auth)
END
```

**Postconditions**:
- result ∈ `object`

### js/auth#AuthManager.initAuthStateListener

```pseudocode
FUNCTION AuthManager.initAuthStateListener(): object
OUTPUT: object

BEGIN
  onAuthStateChanged(…)
END
```

**Postconditions**:
- result ∈ `object`

**Requires**:
- `window`: window ≠ null — Dereferenced via window.location
- `urlParams`: urlParams ≠ null — Dereferenced via urlParams.has
- `style`: style ≠ null — Dereferenced via style.display

**Confinement**:
- `urlParams (in js/auth#AuthManager.initAuthStateListener)` — confined

## Correctness Properties

| Property | Type | Description |
|----------|------|-------------|
| determinism:js/auth#AuthManager.setLoading | invariant | Function js/auth#AuthManager.setLoading is deterministic: same inputs always produce same outputs |
| no-mutation:js/auth#AuthManager.setLoading | invariant | Function js/auth#AuthManager.setLoading does not modify heap state: frame conditions confirm preservation |
| complexity:js/auth#AuthManager.setLoading | structural | Function js/auth#AuthManager.setLoading has time complexity O(1) |
| memory:js/auth#AuthManager.setLoading | structural | Function js/auth#AuthManager.setLoading has constant memory growth |

## Dependencies

| Dependency | Relationship |
|------------|-------------|
| `firebase-init` | imports |
