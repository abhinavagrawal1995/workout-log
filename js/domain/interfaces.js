/**
 * @fileoverview Domain interfaces and type definitions for the workout logging application
 * These interfaces define the core domain concepts and should be used consistently across all modules.
 */

/**
 * Represents a workout routine - a predefined set of exercises
 * @typedef {Object} Routine
 * @property {string} name - The routine name (e.g., "Full Body 1", "Upper Body")
 * @property {Exercise[]} exercises - List of exercises in this routine
 * @property {string} [description] - Optional routine description
 */

/**
 * Represents a specific instance of a routine performed on a date
 * @typedef {Object} Workout
 * @property {string} id - Unique workout identifier (Firestore document ID)
 * @property {string} routineName - Name of the routine this workout is based on
 * @property {string} date - Date when workout was performed (e.g., "Thursday, Sep 04, 2025")
 * @property {ExercisePerformance[]} exercises - How each exercise was performed in this workout
 * @property {string} [source] - Origin of this workout: "paste", "hevy", or undefined (legacy data)
 */

/**
 * Represents an exercise definition within a routine
 * @typedef {Object} Exercise
 * @property {string} name - Exercise name (e.g., "Bench Press", "Plank")
 * @property {string} [details] - Optional exercise details or equipment notes
 * @property {'weight'|'time'|'bodyweight'} type - Type of exercise for UI rendering
 */

/**
 * Represents how an exercise was performed in a specific workout
 * @typedef {Object} ExercisePerformance
 * @property {string} name - Exercise name (must match Exercise.name)
 * @property {string} [details] - Optional performance notes for this session
 * @property {Set[]} sets - All sets performed for this exercise in this workout
 */

/**
 * Represents a single set of an exercise
 * @typedef {Object} Set
 * @property {'warmup'|'normal'|'failure'|'dropset'} setType - Set type (affects volume calculations and display)
 * @property {number} [load] - Weight used in lbs/kg (for weight-based exercises)
 * @property {number} [reps] - Number of repetitions (for weight-based exercises)
 * @property {string} [duration] - Time duration like "1:30", "45s" (for time-based exercises)
 */

/**
 * Represents exercise history data for rendering tables
 * @typedef {Object} ExerciseHistoryEntry
 * @property {string} date - Date of the workout
 * @property {Set[]} sets - Sets performed for this exercise on this date
 * @property {string} workoutId - ID of the workout this entry belongs to
 * @property {string} routineName - Name of the routine this workout was based on
 */

/**
 * Represents aggregated set statistics for table rendering
 * @typedef {Object} SetStatistics
 * @property {number} warmup - Maximum number of warmup sets across all entries
 * @property {number} working - Maximum number of working sets across all entries
 */

// Export types for JSDoc usage (these are just for documentation)
export const Types = {};

/**
 * Utility functions for working with domain objects
 */
export class DomainUtils {
  /**
   * Groups workouts by routine name
   * @param {Workout[]} workouts - Array of workouts to group
   * @returns {Object.<string, Workout[]>} Workouts grouped by routine name
   */
  static groupWorkoutsByRoutine(workouts) {
    const routineGroups = {};
    workouts.forEach((workout) => {
      const routineName = workout.routineName;
      routineGroups[routineName] = routineGroups[routineName] || [];
      routineGroups[routineName].push(workout);
    });
    return routineGroups;
  }
}
