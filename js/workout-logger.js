import { WorkoutParser } from './workout-parser.js';
import { escapeHtml } from './utils.js';

export class WorkoutLogger {
  constructor(dataProvider, navigationManager, cacheManager) {
    this.dataProvider = dataProvider;
    this.navigationManager = navigationManager;
    this.cacheManager = cacheManager;
    this.logInput = document.getElementById('log-input');
    this.errorMessageDiv = document.getElementById('error-message');
    this.logBtn = document.getElementById('log-btn');
    this.setupEventListeners();
  }

  setupEventListeners() {
    if (this.logBtn) this.logBtn.addEventListener('click', () => this.logWorkout());
  }

  setLoading(loading) {
    this.logBtn.disabled = loading;
    this.logBtn.innerHTML = loading
      ? '<span class="spinner-border spinner-border-sm me-2"></span>Saving...'
      : '<i class="bi bi-plus-circle me-2"></i>Log Workout';
  }

  showSuccess(message) {
    const toast = document.createElement('div');
    toast.className = 'alert alert-success alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3';
    toast.style.zIndex = '9999';
    toast.innerHTML = `<i class="bi bi-check-circle me-2"></i>${escapeHtml(message)}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  /**
   * Validates a parsed workout before writing to Firestore.
   * @param {Object} workout
   * @returns {string|null} error message, or null if valid
   */
  #validateWorkout(workout) {
    if (!workout.routineName || typeof workout.routineName !== "string") return "Missing routine name.";
    if (!workout.date || typeof workout.date !== "string") return "Missing workout date.";
    if (!Array.isArray(workout.exercises) || workout.exercises.length === 0) return "No exercises found.";

    for (const ex of workout.exercises) {
      if (!ex.name || typeof ex.name !== "string") return "An exercise is missing a name.";
      if (!Array.isArray(ex.sets) || ex.sets.length === 0) return `${ex.name} has no sets.`;
      for (const set of ex.sets) {
        if (!set.setType) return `${ex.name} has a set with no type.`;
        const hasData = set.load !== undefined || set.reps !== undefined || set.duration !== undefined;
        if (!hasData) return `${ex.name} has an empty set with no load, reps, or duration.`;
      }
    }
    return null;
  }

  async logWorkout() {
    const logText = this.logInput.value.trim();
    this.errorMessageDiv.textContent = '';
    this.errorMessageDiv.classList.add('d-none');

    if (!logText) {
      this.errorMessageDiv.textContent = "Please paste a workout log.";
      this.errorMessageDiv.classList.remove('d-none');
      return;
    }

    let workout;
    try {
      workout = WorkoutParser.parseLogText(logText);
    } catch (error) {
      this.errorMessageDiv.textContent = "Error parsing log: " + error.message;
      this.errorMessageDiv.classList.remove('d-none');
      return;
    }

    const validationError = this.#validateWorkout(workout);
    if (validationError) {
      this.errorMessageDiv.textContent = validationError;
      this.errorMessageDiv.classList.remove('d-none');
      return;
    }

    this.setLoading(true);
    try {
      const isDuplicate = await this.dataProvider.hasDuplicate(workout.date, workout.routineName);
      if (isDuplicate) {
        this.errorMessageDiv.textContent = `A workout for ${workout.routineName} already exists for ${workout.date}.`;
        this.errorMessageDiv.classList.remove('d-none');
        return;
      }

      await this.dataProvider.saveWorkout(workout);
      const uid = this.dataProvider.getUserId();
      if (uid) this.cacheManager.clearCache(uid);
      this.logInput.value = "";
      this.showSuccess("Workout logged!");
      this.navigationManager.showPage('output-page');
    } catch (error) {
      this.errorMessageDiv.textContent = "Failed to save workout. Please try again.";
      this.errorMessageDiv.classList.remove('d-none');
    } finally {
      this.setLoading(false);
    }
  }
}
