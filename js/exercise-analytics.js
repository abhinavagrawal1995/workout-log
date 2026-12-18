/**
 * Computes the maximum warmup and working set counts across history entries.
 * @param {ExerciseHistoryEntry[]} history
 * @returns {{ warmup: number, working: number }}
 */
export function calculateMaxSets(history) {
  let maxWarmup = 0;
  let maxWorking = 0;
  for (const entry of history) {
    let warmup = 0;
    let working = 0;
    for (const set of entry.sets) {
      if (set.setType === "warmup") warmup++;
      else working++;
    }
    maxWarmup = Math.max(maxWarmup, warmup);
    maxWorking = Math.max(maxWorking, working);
  }
  return { warmup: maxWarmup, working: maxWorking };
}

/**
 * Finds which history entries are PRs (best working volume).
 * @param {ExerciseHistoryEntry[]} history - current routine history
 * @param {ExerciseHistoryEntry[]} allHistory - all routines combined
 * @param {Object} strategy - exercise type strategy
 * @returns {Set<number>} indices into history that are PRs
 */
export function findPREntries(history, allHistory, strategy) {
  const prEntries = new Set();
  // Time-based exercises don't have meaningful PRs
  if (strategy.aggregateLabel === "Total Time") return prEntries;

  const values = new Map();
  let best = 0;
  for (const entry of allHistory) {
    const val = strategy.calcWorkingValue(entry.sets);
    values.set(entry, val);
    if (val > best) best = val;
  }
  if (best === 0) return prEntries;

  history.forEach((entry, i) => {
    const val = values.get(entry) ?? strategy.calcWorkingValue(entry.sets);
    if (val === best) prEntries.add(i);
  });
  return prEntries;
}

/**
 * Generates trend HTML comparing latest vs previous entry.
 * @param {ExerciseHistoryEntry[]} history
 * @param {Object} strategy - exercise type strategy
 * @returns {string} HTML string for trend indicator
 */
export function getTrendHtml(history, strategy) {
  if (history.length < 2) return "";
  const latest = strategy.calcWorkingValue(history[0].sets);
  const previous = strategy.calcWorkingValue(history[1].sets);
  if (previous <= 0) return "";

  const pct = Math.round(((latest - previous) / previous) * 100);
  if (pct > 0) return ` <span class="trend-up" title="+${pct}% vs last">↑${pct}%</span>`;
  if (pct < 0) return ` <span class="trend-down" title="${pct}% vs last">↓${Math.abs(pct)}%</span>`;
  return ` <span class="trend-flat" title="Same as last">→</span>`;
}
