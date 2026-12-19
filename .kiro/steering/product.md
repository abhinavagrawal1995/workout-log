# Product

Fitness tracking app. Parses Hevy workout logs, stores in Firestore, renders exercise progression tables organized by routine.

## Key Behaviors
- Routine tabs sorted by most recent workout, showing "Xd ago"
- Exercises sorted by frequency within each routine tab
- Cross-routine history: 2 faded preview rows below each exercise, expandable for more
- PR highlighting (🏆) on best working volume across all routines
- Trend arrows comparing latest vs previous workout (↑12%, ↓5%, →)
- History collapsed after 5 rows with "Show N older" expand
- Warmup vs working sets tracked and displayed separately
- Public sharing via `?uid=` URL parameter, cached 24h in localStorage
- Dev mode via `?dev=true` — bypasses cache, shows debug info

## Parser
- Accepts any routine name (first line of pasted text)
- Date line must contain "at" or a recognizable date format (month name, MM/DD)
- Exercise names: letters, numbers, hyphens, apostrophes, optional (details)
- Sets: weight×reps (including decimals), bodyweight reps, or duration
- [Warm-up] tag detection is case-insensitive

## Known Patterns
- Some historical data has isWarmup:false on warmup sets — use tools/fix-warmups.js to correct
- Legacy workouts use `type` instead of `routineName` — fallback exists in DomainUtils
