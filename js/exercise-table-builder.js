import { calculateMaxSets, findPREntries, getTrendHtml } from "./exercise-analytics.js";
import { getExerciseStrategy } from "./exercise-strategies.js";
import { escapeHtml } from "./utils.js";

const CROSS_ROUTINE_PREVIEW_COUNT = 2;
const VISIBLE_ROWS = 5;

let collapseCounter = 0;

function formatShortDate(dateStr) {
  const match = dateStr.match(/([A-Z][a-z]{2})\s+(\d{1,2})/);
  if (match) return `${match[1]} ${parseInt(match[2])}`;
  return escapeHtml(dateStr);
}

function safeId(str) {
  return str.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase();
}

/**
 * Generates the full HTML for all exercise tables within a routine.
 */
export function generateExerciseTablesHTML(currentExercises, crossExercises, canDelete) {
  let html = "";
  const sorted = Object.entries(currentExercises).sort((a, b) => b[1].length - a[1].length);
  for (const [name, history] of sorted) {
    const crossHistory = crossExercises[name] || [];
    html += generateExerciseTableHTML(name, history, canDelete, crossHistory);
  }
  return html;
}

function generateExerciseTableHTML(name, history, canDelete, crossHistory) {
  const allEntries = [...history, ...crossHistory];
  const maxSets = calculateMaxSets(allEntries);
  const strategy = getExerciseStrategy(history);
  const prEntries = findPREntries(history, allEntries, strategy);
  const trendHtml = getTrendHtml(history, strategy);

  let html = `
      <div class="card mb-4 shadow-sm border-0">
        <div class="card-header exercise-header">
          <h4 class="mb-0 text-white fw-bold">
            <i class="bi bi-trophy me-2"></i>${escapeHtml(name)}${trendHtml}
          </h4>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover mb-0">`;
  html += generateTableHeader(maxSets, canDelete, strategy);
  html += `<tbody>`;

  const hasOlder = history.length > VISIBLE_ROWS;
  const olderId = `older-${safeId(name)}-${++collapseCounter}`;

  history.forEach((entry, index) => {
    if (hasOlder && index === VISIBLE_ROWS) {
      html += `</tbody><tbody class="collapse" id="${olderId}">`;
    }
    html += generateTableRow(entry, index + 1, maxSets, canDelete, strategy, prEntries.has(index));
  });

  html += `</tbody>`;

  if (crossHistory.length > 0) {
    const collapseId = `cross-${safeId(name)}-${++collapseCounter}`;
    const previewCount = Math.min(CROSS_ROUTINE_PREVIEW_COUNT, crossHistory.length);
    const hasMore = crossHistory.length > previewCount;

    html += `<tbody class="cross-routine-preview">`;
    crossHistory.slice(0, previewCount).forEach((entry, index) => {
      html += generateTableRow({ ...entry, workoutId: null }, index + 1, maxSets, canDelete, strategy);
    });
    html += `</tbody>`;

    if (hasMore) {
      html += `<tbody class="collapse cross-routine-preview" id="${collapseId}">`;
      crossHistory.slice(previewCount).forEach((entry, index) => {
        html += generateTableRow({ ...entry, workoutId: null }, index + previewCount + 1, maxSets, canDelete, strategy);
      });
      html += `</tbody>`;
    }
  }

  html += `</table></div>`;

  if (hasOlder) {
    html += `
          <div class="text-center py-2">
            <button class="btn btn-sm btn-outline-secondary" type="button" data-bs-toggle="collapse" data-bs-target="#${olderId}">
              <i class="bi bi-chevron-down me-1"></i>Show ${history.length - VISIBLE_ROWS} older
            </button>
          </div>`;
  }

  if (crossHistory.length > CROSS_ROUTINE_PREVIEW_COUNT) {
    const crossCollapseId = `cross-${safeId(name)}-${collapseCounter}`;
    html += `
          <div class="cross-routine-toggle">
            <button class="btn btn-sm btn-outline-secondary w-100" type="button" data-bs-toggle="collapse" data-bs-target="#${crossCollapseId}">
              <i class="bi bi-clock-history me-1"></i>Show ${crossHistory.length - CROSS_ROUTINE_PREVIEW_COUNT} more from other routines
            </button>
          </div>`;
  }

  html += `</div></div>`;
  return html;
}

function generateTableHeader(maxSets, canDelete, strategy) {
  let html = `<thead class="table-dark"><tr><th class="text-center">#</th><th>Date</th>`;
  html += strategy.headerCells(maxSets);
  html += `<th>${strategy.aggregateLabel}</th>`;
  if (canDelete) html += `<th class="delete-col"></th>`;
  html += `</tr>`;

  const subHeader = strategy.subHeaderRow(maxSets, canDelete);
  if (subHeader) html += subHeader;

  html += `</thead>`;
  return html;
}

function generateTableRow(entry, rowNumber, maxSets, canDelete, strategy, isPR = false) {
  const rowClass = rowNumber % 2 === 0 ? "table-row-even" : "table-row-odd";
  const dividerClass = rowNumber > 1 ? "table-row-divider" : "";
  const routineBadge = entry.routineName && entry._fromOtherRoutine
    ? ` <span class="badge bg-secondary badge-routine">${escapeHtml(entry.routineName)}</span>`
    : "";

  let html = `<tr class="${rowClass} ${dividerClass}"><td class="row-number">${rowNumber}</td><td class="workout-date" title="${escapeHtml(entry.date)}">${formatShortDate(entry.date)}${routineBadge}</td>`;

  const warmupSets = entry.sets.filter((s) => s.setType === "warmup");
  const workingSets = entry.sets.filter((s) => s.setType !== "warmup");

  let aggregate = 0;
  for (let j = 0; j < maxSets.warmup; j++) {
    html += strategy.renderWarmupCell(warmupSets[j]);
  }
  for (let j = 0; j < maxSets.working; j++) {
    const set = workingSets[j];
    html += strategy.renderWorkingCell(set);
    if (set) aggregate += strategy.computeSetVolume(set);
  }

  html += strategy.formatAggregate(aggregate, isPR);

  if (canDelete && entry.workoutId) {
    html += `<td class="text-center" class="delete-col"><button class="btn btn-outline-danger btn-sm delete-workout-btn" data-workout-id="${escapeHtml(entry.workoutId)}" data-date="${escapeHtml(entry.date)}" data-source="${escapeHtml(entry.source || "")}" title="Delete workout"><i class="bi bi-trash"></i></button></td>`;
  } else if (canDelete) {
    html += `<td></td>`;
  }

  html += `</tr>`;
  return html;
}
