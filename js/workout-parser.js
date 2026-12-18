export class WorkoutParser {
  /**
   * Parses workout log text and returns a Workout object
   * @param {string} text - Raw workout log text
   * @returns {Workout} Parsed workout following domain model
   */
  static parseLogText(text) {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const workout = { routineName: "", date: "", exercises: [], source: "paste" };
    let currentExercise = null;
    let state = "FIND_ROUTINE";

    for (const line of lines) {
      if (state === "FIND_ROUTINE") {
        // First non-empty line is the routine name
        workout.routineName = line;
        state = "FIND_DATE";
        continue;
      }

      if (state === "FIND_DATE") {
        const match = line.match(/^(.*?)\s+at\s+.*$/i);
        if (match) {
          workout.date = match[1];
          state = "PARSE_EXERCISES";
          continue;
        }
        // Fallback: line that looks like a date (contains month name or digits with commas)
        if (/(?:january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[\/\-]\d{1,2})/i.test(line)) {
          workout.date = line;
          state = "PARSE_EXERCISES";
          continue;
        }
      }

      if (state === "PARSE_EXERCISES") {
        if (/^@/.test(line) || /^https?:\/\//i.test(line)) continue;
        const exerciseMatch = line.match(/^([A-Za-z0-9\s'\-]+?)(?:\s*\((.*?)\))?$/);
        if (exerciseMatch) {
          if (currentExercise) workout.exercises.push(currentExercise);
          currentExercise = {
            name: exerciseMatch[1].trim(),
            details: exerciseMatch[2] || "",
            sets: []
          };
          continue;
        }

        const setMatch = line.match(/^Set \d+:\s*(.*)$/);
        if (setMatch && currentExercise) {
          const setData = setMatch[1];
          const set = { setType: /\[warm-?up\]/i.test(setData) ? "warmup" : "normal" };
          const cleanData = setData.replace(/\s*\[warm-?up\]\s*/i, '').trim();
          
          // Try to match weight x reps format (e.g., "135 lbs x 8", "60 x 10")
          const weightRepsMatch = cleanData.match(/(\d+\.?\d*)\s*(?:lbs|kg)?\s*x\s*(\d+)/i);
          if (weightRepsMatch) {
            set.load = parseFloat(weightRepsMatch[1]);
            set.reps = parseInt(weightRepsMatch[2]);
          } 
          // Try to match bodyweight reps format (e.g., "10 reps", "15")
          else {
            const bodyweightRepsMatch = cleanData.match(/^(\d+)\s*(?:reps?)?$/i);
            if (bodyweightRepsMatch) {
              set.reps = parseInt(bodyweightRepsMatch[1]);
            } else {
              set.duration = cleanData;
            }
          }
          
          currentExercise.sets.push(set);
        }
      }
    }

    if (currentExercise) workout.exercises.push(currentExercise);
    
    if (!workout.routineName) {
      throw new Error("Could not find routine name (expected as first line)");
    }
    if (!workout.date) {
      throw new Error("Could not find workout date (expected line with 'at' or a recognizable date format)");
    }
    if (workout.exercises.length === 0) {
      throw new Error("No exercises found (expected exercise names followed by 'Set N:' lines)");
    }
    
    return workout;
  }
}