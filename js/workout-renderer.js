import { DomainUtils } from "./domain/interfaces.js";
import { generateExerciseTablesHTML } from "./exercise-table-builder.js";
import { escapeHtml } from "./utils.js";

const MS_PER_DAY = 86400000;

export class WorkoutRenderer {
  constructor(dataProvider, cacheManager) {
    this.dataProvider = dataProvider;
    this.cacheManager = cacheManager;
    this.tabsContainer = document.getElementById("tab-buttons-container");
    this.contentsContainer = document.getElementById("tab-contents-container");
    this.noHistoryMessage = document.getElementById("no-history-message");
    this.setupDeleteListeners();
  }

  async renderHistory() {
    if (!this.dataProvider.isAuthenticated()) return;
    const uid = this.dataProvider.getUserId();
    await this.renderHistoryForUser(uid, true);
  }

  async renderHistoryPublic(uid) {
    await this.renderHistoryForUser(uid, false);
  }

  async renderHistoryForUser(uid, canDelete = false) {
    this.clearTabs();
    this.noHistoryMessage.classList.add("d-none");
    this.contentsContainer.innerHTML = '<div class="text-center py-4"><span class="spinner-border text-primary"></span></div>';
    this.canDelete = canDelete;

    if (this.cacheManager.hasValidCache(uid)) {
      const cachedWorkouts = this.cacheManager.getCachedData(uid);
      if (cachedWorkouts && cachedWorkouts.length > 0) {
        const workoutsWithIds = canDelete
          ? cachedWorkouts.map((w) => ({ ...w, id: w.id || w.workoutId }))
          : cachedWorkouts;
        this.renderWorkoutTabs(workoutsWithIds, canDelete);
        this.showCacheStatus(uid, true);
        return;
      }
    }

    try {
      const workouts = await this.dataProvider.getWorkouts({ uid });
      if (workouts.length === 0) {
        this.contentsContainer.innerHTML = "";
        this.noHistoryMessage.classList.remove("d-none");
        return;
      }
      this.cacheManager.setCachedData(uid, workouts);
      this.renderWorkoutTabs(workouts, canDelete);
      this.showCacheStatus(uid, false);
    } catch (error) {
      console.error("Error fetching workouts:", error);
      this.contentsContainer.innerHTML = "";
      this.noHistoryMessage.classList.remove("d-none");
      this.noHistoryMessage.innerHTML = `
        <i class="bi bi-exclamation-triangle text-danger" style="font-size: 4rem;"></i>
        <h4 class="text-danger mt-3">Failed to load workouts</h4>
        <p class="text-muted">Please check your connection and try again.</p>`;
    }
  }

  clearTabs() {
    this.tabsContainer.innerHTML = "";
    this.contentsContainer.innerHTML = "";
  }

  renderWorkoutTabs(workouts, canDelete = false) {
    this.contentsContainer.innerHTML = "";

    // Cache parsed timestamps once for all sort operations
    for (const w of workouts) {
      if (w._ts === undefined) w._ts = new Date(w.date).getTime() || 0;
    }

    // Pre-compute the full exercise-by-name map once
    const allExerciseMap = this.#groupExercisesByName(workouts);

    const workoutsByRoutine = DomainUtils.groupWorkoutsByRoutine(workouts);
    let isFirst = true;

    Object.entries(workoutsByRoutine)
      .sort(([, a], [, b]) => {
        const latestA = Math.max(...a.map((w) => w._ts));
        const latestB = Math.max(...b.map((w) => w._ts));
        return latestB - latestA;
      })
      .forEach(([routineName, workoutList], index) => {
        const { button, content } = this.createTab(routineName, workoutList, canDelete, index, allExerciseMap);
        if (isFirst) {
          button.classList.add("active");
          content.classList.add("show", "active");
          isFirst = false;
        }
      });
  }

  createTab(routineName, workouts, canDelete, index, allExerciseMap) {
    const tabId = `tab-${routineName.replace(/\s+/g, "-").toLowerCase()}-${index}`;
    const button = this.createTabButton(routineName, tabId, workouts);
    const content = this.createTabContent(workouts, canDelete, tabId, routineName, allExerciseMap);
    button.onclick = () => this.activateTab(button, content);
    return { button, content };
  }

  createTabButton(routineName, tabId, workouts) {
    const button = document.createElement("button");
    let daysAgo = "";
    if (workouts.length > 0) {
      const latest = Math.max(...workouts.map((w) => w._ts).filter((t) => t > 0));
      if (latest > 0) {
        const days = Math.floor((Date.now() - latest) / MS_PER_DAY);
        daysAgo = `<br><small class="tab-days-ago">${days === 0 ? "Today" : days === 1 ? "1 day ago" : days + "d ago"}</small>`;
      }
    }
    button.innerHTML = `<i class="bi bi-calendar-check me-2"></i>${escapeHtml(routineName)}${daysAgo}`;
    button.classList.add("nav-link", "btn", "btn-outline-primary", "mx-1");
    button.setAttribute("data-bs-toggle", "pill");
    button.setAttribute("data-bs-target", `#${tabId}`);
    button.setAttribute("role", "tab");
    this.tabsContainer.appendChild(button);
    return button;
  }

  createTabContent(workouts, canDelete, tabId, routineName, allExerciseMap) {
    const content = document.createElement("div");
    content.classList.add("tab-pane", "fade");
    content.id = tabId;
    content.setAttribute("role", "tabpanel");

    // Current routine exercises
    const exerciseNames = new Set();
    workouts.forEach((w) => w.exercises.forEach((ex) => exerciseNames.add(ex.name)));
    const currentExercises = this.#groupExercisesByName(workouts);

    // Cross-routine: derive from pre-computed map, filter to matching exercise names, exclude current routine
    const crossExercises = {};
    for (const name of exerciseNames) {
      const all = allExerciseMap[name] || [];
      const cross = all.filter((e) => e.routineName !== routineName);
      if (cross.length > 0) {
        crossExercises[name] = cross.map((e) => ({ ...e, _fromOtherRoutine: true }));
      }
    }

    content.innerHTML = generateExerciseTablesHTML(currentExercises, crossExercises, canDelete);
    this.contentsContainer.appendChild(content);
    return content;
  }

  activateTab(activeButton, activeContent) {
    this.tabsContainer.querySelectorAll(".nav-link").forEach((b) => b.classList.remove("active"));
    this.contentsContainer.querySelectorAll(".tab-pane").forEach((c) => c.classList.remove("show", "active"));
    activeButton.classList.add("active");
    activeContent.classList.add("show", "active");
  }

  #groupExercisesByName(workouts, exerciseNameFilter = null) {
    const exercises = {};
    workouts.forEach((workout) => {
      workout.exercises.forEach((exercise) => {
        if (exerciseNameFilter && !exerciseNameFilter.has(exercise.name)) return;
        exercises[exercise.name] = exercises[exercise.name] || [];
        exercises[exercise.name].push({
          date: workout.date,
          _ts: workout._ts,
          sets: exercise.sets,
          workoutId: workout.id,
          routineName: workout.routineName,
          source: workout.source,
        });
      });
    });
    // Sort by date (newest first) using cached timestamps
    Object.values(exercises).forEach((entries) => {
      entries.sort((a, b) => (b._ts || 0) - (a._ts || 0));
    });
    return exercises;
  }

  async deleteWorkout(workoutId) {
    try {
      await this.dataProvider.deleteWorkout(workoutId);
      const uid = this.dataProvider.getUserId();
      if (uid) this.cacheManager.clearCache(uid);
      this.renderHistory();
    } catch (error) {
      console.error("Error deleting workout:", error);
      this.#showError("Failed to delete workout. Please try again.");
    }
  }

  #showError(message) {
    const toast = document.createElement("div");
    toast.className = "alert alert-danger alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3";
    toast.style.zIndex = "9999";
    toast.innerHTML = `<i class="bi bi-exclamation-circle me-2"></i>${escapeHtml(message)}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  }

  showCacheStatus(uid, fromCache) {
    const urlParams = new URLSearchParams(window.location.search);
    if (!this.cacheManager.isDevMode() && !urlParams.has("cache")) return;

    const statusDiv = document.getElementById("cache-status") || this.#createCacheStatusDiv();

    if (this.cacheManager.isDevMode()) {
      const deleteMsg = this.canDelete ? " | Delete buttons enabled" : "";
      statusDiv.innerHTML = `
        <div class="alert alert-warning alert-dismissible fade show" role="alert">
          <i class="bi bi-exclamation-triangle me-2"></i>
          <strong>DEV MODE:</strong> Cache bypassed - Always fetching fresh data${deleteMsg}
          <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>`;
      return;
    }

    const cacheInfo = this.cacheManager.getCacheInfo(uid);
    let html = `
      <div class="alert alert-info alert-dismissible fade show" role="alert">
        <i class="bi bi-info-circle me-2"></i>
        <strong>Cache Status:</strong> ${fromCache ? "Data loaded from cache" : "Fresh data fetched and cached"}`;
    if (cacheInfo.exists) {
      html += `<br><small>Cached: ${cacheInfo.timestamp} | Age: ${cacheInfo.age} min | Remaining: ${cacheInfo.remainingTime} min | Workouts: ${cacheInfo.workoutCount}</small>`;
    }
    html += `<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
    statusDiv.innerHTML = html;
  }

  #createCacheStatusDiv() {
    const div = document.createElement("div");
    div.id = "cache-status";
    div.className = "container mt-2";
    const navbar = document.querySelector(".navbar");
    if (navbar && navbar.nextSibling) navbar.parentNode.insertBefore(div, navbar.nextSibling);
    else document.body.insertBefore(div, document.body.firstChild);
    return div;
  }

  setupDeleteListeners() {
    this.contentsContainer.addEventListener("click", (event) => {
      const btn = event.target.closest(".delete-workout-btn");
      if (!btn) return;

      const workoutId = btn.getAttribute("data-workout-id");
      const date = btn.getAttribute("data-date");
      const source = btn.getAttribute("data-source");

      if (source === "hevy") {
        alert("This workout was synced from Hevy. Delete it in the Hevy app, then re-sync here.");
        return;
      }
      if (confirm(`Are you sure you want to delete the workout from ${date}?`)) {
        this.deleteWorkout(workoutId);
      }
    });
  }
}
