import { WorkoutParser } from "../js/workout-parser.js";
const sample = `Day1 upper focus
Friday, Nov 13, 2026 at 7:33 AM
Bench Press (Dumbbell)
Set 1: 50 lbs x 6 [Warmup]
Set 2: 70 lbs x 9
@hevyapp
https://hevy.com/workout/abc`;
const w = WorkoutParser.parseLogText(sample);
console.assert(w.routineName === "Day1 upper focus", "routine");
console.assert(w.exercises.length === 1, "exercises " + w.exercises.length);
console.assert(w.exercises[0].sets[0].setType === "warmup", "warmup");
console.assert(w.exercises[0].sets[1].load === 70 && w.exercises[0].sets[1].reps === 9, "set");
console.log("parser tests passed");
