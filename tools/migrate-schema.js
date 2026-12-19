#!/usr/bin/env node
/**
 * Migrate backup JSON to new schema:
 * - workout.type → workout.routineName (delete type)
 * - set.isWarmup → set.setType (delete isWarmup)
 * - Add source: "paste" to all workouts
 *
 * Usage: node tools/migrate-schema.js backups/workout-backup-2026-04-14-fixed.json
 * Writes to: backups/workout-backup-migrated.json
 */

const fs = require("fs");

const input = process.argv[2];
if (!input) {
  console.error("Usage: node tools/migrate-schema.js <backup.json>");
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(input, "utf8"));
let workoutCount = 0;
let setCount = 0;

for (const uid of Object.keys(data.users)) {
  for (const workout of data.users[uid].workouts) {
    // Migrate type → routineName
    if (workout.type && !workout.routineName) {
      workout.routineName = workout.type;
    }
    delete workout.type;

    // Add source
    if (!workout.source) {
      workout.source = "paste";
    }

    // Migrate sets
    for (const ex of workout.exercises || []) {
      for (const set of ex.sets || []) {
        if (set.isWarmup !== undefined && set.setType === undefined) {
          set.setType = set.isWarmup ? "warmup" : "normal";
        }
        delete set.isWarmup;
        setCount++;
      }
    }
    workoutCount++;
  }
}

const output = input.replace(/\.json$/, "-migrated.json");
fs.writeFileSync(output, JSON.stringify(data, null, 2));
console.log(`Migrated ${workoutCount} workouts, ${setCount} sets → ${output}`);
