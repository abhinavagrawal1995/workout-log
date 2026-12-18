/**
 * @fileoverview Exercise type strategies — replaces if/else chains in table builder and analytics.
 * Each strategy defines how to render headers, cells, and compute aggregates for an exercise type.
 */

import { escapeHtml } from "./utils.js";

const EMPTY_CELL = "<td>-</td>";

/** @param {string} duration */
function parseDurationToSeconds(duration) {
  if (!duration || duration === "-") return 0;
  const str = duration.toLowerCase().trim();
  const colonMatch = str.match(/^(\d+):(\d+)$/);
  if (colonMatch) return parseInt(colonMatch[1]) * 60 + parseInt(colonMatch[2]);
  let total = 0;
  const minMatch = str.match(/(\d+)\s*min/);
  const secMatch = str.match(/(\d+)\s*s/);
  if (minMatch) total += parseInt(minMatch[1]) * 60;
  if (secMatch) total += parseInt(secMatch[1]);
  if (!minMatch && !secMatch) {
    const numMatch = str.match(/(\d+)/);
    if (numMatch) total = parseInt(numMatch[1]);
  }
  return total;
}

/** @param {number} totalSeconds */
function formatTotalTime(totalSeconds) {
  if (totalSeconds === 0) return "-";
  const min = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  if (min > 0) return sec > 0 ? `${min}:${sec.toString().padStart(2, "0")}` : `${min}:00`;
  return `${sec}s`;
}

const weightStrategy = {
  colsPerSet: 2,
  aggregateLabel: "Working Volume",
  subHeaderLabel: "(lbs)",

  headerCells(maxSets) {
    let html = "";
    for (let i = 1; i <= maxSets.warmup; i++) html += `<th colspan="2">W${i}</th>`;
    for (let i = 1; i <= maxSets.working; i++) html += `<th colspan="2">${i}</th>`;
    return html;
  },

  subHeaderRow(maxSets, canDelete) {
    let html = "<tr><th></th><th></th>";
    for (let i = 0; i < maxSets.warmup + maxSets.working; i++) html += "<th>Load</th><th>Reps</th>";
    html += `<th>${this.subHeaderLabel}</th>`;
    if (canDelete) html += "<th></th>";
    return html + "</tr>";
  },

  renderWarmupCell(set) {
    if (!set) return "<td>-</td><td>-</td>";
    if (set.duration) return `<td colspan="2" class="warmup-set">${escapeHtml(set.duration)}</td>`;
    const load = set.load ?? "-";
    const reps = set.reps ?? "-";
    return `<td class="warmup-set">${escapeHtml(load)}</td><td class="warmup-set">${escapeHtml(reps)}</td>`;
  },

  renderWorkingCell(set) {
    if (!set) return "<td>-</td><td>-</td>";
    if (set.duration) return `<td colspan="2">${escapeHtml(set.duration)}</td>`;
    const load = set.load ?? "-";
    const reps = set.reps ?? "-";
    return `<td>${escapeHtml(load)}</td><td>${escapeHtml(reps)}</td>`;
  },

  computeSetVolume(set) {
    return (set.load !== undefined && set.reps !== undefined) ? set.load * set.reps : 0;
  },

  formatAggregate(total, isPR) {
    return `<td${isPR ? ' class="pr-cell"' : ''}>${total || "-"}</td>`;
  },

  calcWorkingValue(sets) {
    return sets.filter(s => s.setType !== "warmup").reduce((sum, s) => sum + (s.load || 0) * (s.reps || 0), 0);
  },
};

const bodyweightStrategy = {
  colsPerSet: 1,
  aggregateLabel: "Total Reps",
  subHeaderLabel: null,

  headerCells(maxSets) {
    let html = "";
    for (let i = 1; i <= maxSets.warmup; i++) html += `<th>W${i}</th>`;
    for (let i = 1; i <= maxSets.working; i++) html += `<th>${i}</th>`;
    return html;
  },

  subHeaderRow() { return null; },

  renderWarmupCell(set) {
    return set && set.reps !== undefined ? `<td class="warmup-set">${escapeHtml(set.reps)}</td>` : EMPTY_CELL;
  },

  renderWorkingCell(set) {
    return set && set.reps !== undefined ? `<td>${escapeHtml(set.reps)}</td>` : EMPTY_CELL;
  },

  computeSetVolume(set) {
    return set.reps || 0;
  },

  formatAggregate(total, isPR) {
    return `<td${isPR ? ' class="pr-cell"' : ''}>${total || "-"}</td>`;
  },

  calcWorkingValue(sets) {
    return sets.filter(s => s.setType !== "warmup").reduce((sum, s) => sum + (s.reps || 0), 0);
  },
};

const timeStrategy = {
  colsPerSet: 1,
  aggregateLabel: "Total Time",
  subHeaderLabel: null,

  headerCells(maxSets) {
    let html = "";
    for (let i = 1; i <= maxSets.warmup; i++) html += `<th>W${i}</th>`;
    for (let i = 1; i <= maxSets.working; i++) html += `<th>${i}</th>`;
    return html;
  },

  subHeaderRow() { return null; },

  renderWarmupCell(set) {
    return set && set.duration ? `<td class="warmup-set">${escapeHtml(set.duration)}</td>` : EMPTY_CELL;
  },

  renderWorkingCell(set) {
    return set && set.duration ? `<td>${escapeHtml(set.duration)}</td>` : EMPTY_CELL;
  },

  computeSetVolume(set) {
    return parseDurationToSeconds(set.duration || "");
  },

  formatAggregate(total) {
    return `<td>${formatTotalTime(total)}</td>`;
  },

  calcWorkingValue(sets) {
    return sets.filter(s => s.setType !== "warmup").reduce((sum, s) => sum + parseDurationToSeconds(s.duration || ""), 0);
  },
};

/**
 * Returns the appropriate rendering strategy for an exercise based on its history.
 * @param {ExerciseHistoryEntry[]} history
 * @returns {Object} strategy object
 */
export function getExerciseStrategy(history) {
  if (history.length === 0 || history[0].sets.length === 0) return weightStrategy;

  const allTimeBased = history.every(e => e.sets.every(s => s.duration !== undefined));
  if (allTimeBased) return timeStrategy;

  const allBodyweight = history.every(e => e.sets.every(s => s.reps !== undefined && s.load === undefined && s.duration === undefined));
  if (allBodyweight) return bodyweightStrategy;

  return weightStrategy;
}

export { parseDurationToSeconds, formatTotalTime };
