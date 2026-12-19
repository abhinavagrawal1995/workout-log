# Interfaces

> Module: `js/domain/interfaces` · Group: Js
> Back to [design overview](../design.md) · [behavior](../behavior.md)

## Purpose

Defines the domain's JSDoc type contracts (documentation-only, with no runtime behavior) and provides domain utility helpers such as grouping workouts by routine.. Design notes: Type exports exist purely for JSDoc documentation and editor tooling — they carry no runtime semantics and should not be relied on for validation or type enforcement.; The module mixes documentation-only type declarations with executable domain utilities, so consumers importing it for types get no behavioral guarantees from those exports.

## Data Structures

### DomainUtils (class)

## Operations

### js/domain/interfaces#DomainUtils.groupWorkoutsByRoutine

```pseudocode
FUNCTION DomainUtils.groupWorkoutsByRoutine(workouts: object): object
INPUT: workouts
OUTPUT: object

BEGIN
  routineGroups ← {}
  workouts.forEach(…)
  RETURN routineGroups
END
```

**Preconditions**:
- `workouts` ≠ null

**Postconditions**:
- result ∈ `object`

**Requires**:
- `workouts`: workouts ≠ null — Dereferenced via workouts.forEach
- `workout`: workout ≠ null — Dereferenced via workout.routineName

**Ensures**:
- `return`: return ≠ null — Returns known non-null value
