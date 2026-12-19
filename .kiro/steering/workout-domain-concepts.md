# Workout Domain Concepts

This document defines the core domain concepts and terminology for the workout logging application. All code should follow these definitions consistently.

## Core Domain Entities

### Routine
A **Routine** is a predefined workout program or template containing a specific set of exercises.
- Examples: "Full Body 1", "Upper Body", "Push Day", "Pull Day"
- A routine defines WHAT exercises are included
- Routines are templates that get instantiated as workouts

### Workout
A **Workout** is a specific instance of a routine performed on a particular date.
- A workout is WHEN a routine was performed
- Contains the actual performance data (sets, reps, weights, times)
- Multiple workouts can be instances of the same routine on different dates

### Exercise
An **Exercise** is a specific movement or activity within a routine.
- Examples: "Bench Press", "Plank", "Deadlift", "Running"
- Exercises can appear in multiple routines
- Each exercise has a consistent name across all routines

### Set
A **Set** is a single execution of an exercise with specific parameters.
- Contains performance data: reps, load (weight), duration, etc.
- Can be marked as warmup or working set
- Different exercises may have different set types (weight-based vs time-based)

## Data Structure Interfaces

### Routine Interface
```javascript
/**
 * @typedef {Object} Routine
 * @property {string} name - The routine name (e.g., "Full Body 1")
 * @property {Exercise[]} exercises - List of exercises in this routine
 * @property {string} [description] - Optional routine description
 */
```

### Workout Interface
```javascript
/**
 * @typedef {Object} Workout
 * @property {string} id - Unique workout identifier
 * @property {string} routineName - Name of the routine this workout is based on
 * @property {string} date - Date when workout was performed (e.g., "Thursday, Sep 04, 2025")
 * @property {ExercisePerformance[]} exercises - How each exercise was performed
 */
```

### Exercise Interface
```javascript
/**
 * @typedef {Object} Exercise
 * @property {string} name - Exercise name (e.g., "Bench Press")
 * @property {string} [details] - Optional exercise details or notes
 * @property {'weight'|'time'|'bodyweight'} type - Type of exercise
 */
```

### Exercise Performance Interface
```javascript
/**
 * @typedef {Object} ExercisePerformance
 * @property {string} name - Exercise name
 * @property {string} [details] - Optional performance notes
 * @property {Set[]} sets - All sets performed for this exercise
 */
```

### Set Interface
```javascript
/**
 * @typedef {Object} Set
 * @property {boolean} isWarmup - Whether this is a warmup set
 * @property {number} [load] - Weight used (for weight-based exercises)
 * @property {number} [reps] - Number of repetitions (for weight-based exercises)
 * @property {string} [duration] - Time duration (for time-based exercises)
 */
```

## Terminology Guidelines

### Use These Terms
- **Routine** (not "workout type")
- **Workout** (for specific instances)
- **Exercise Performance** (when referring to how an exercise was done in a workout)
- **Working Sets** vs **Warmup Sets**

### Avoid These Terms
- "Workout Type" (use "Routine" instead)
- "Exercise Type" when referring to routines
- Mixing "workout" and "routine" concepts

## UI/UX Guidelines

### Navigation
- Tabs should be labeled with routine names (e.g., "Full Body 1", "Upper Body")
- Each tab shows workout instances for that specific routine
- Exercise tables show performance history for exercises within that routine context

### Data Display
- Group workout history by routine
- Show exercise progression within each routine separately
- Clearly distinguish between warmup and working sets
- Use appropriate metrics (weight/reps vs time) based on exercise type

### Data Entry
- Parse routine name from workout logs
- Create workout instances with proper routine association
- Maintain exercise names consistently across routines

## Implementation Notes

### Backward Compatibility
- Existing `workout.type` maps to `routine.name`
- Existing workout data becomes workout instances
- Parser continues to work with current text format

### Data Storage
- Store workouts with routine references
- Maintain exercise name consistency
- Preserve set-level performance data

### Code Organization
- Use interfaces consistently across all modules
- Validate data against type definitions
- Group operations by domain entity (routine operations, workout operations, etc.)