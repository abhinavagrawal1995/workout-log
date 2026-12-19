# Utils

> Module: `js/utils` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Handles js/utils functionality

## Operations

### js/utils#escapeHtml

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
