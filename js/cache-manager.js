/**
 * Cache Manager for public workout data.
 * Provides browser caching with dev parameter override.
 */
export class CacheManager {
  constructor() {
    this.CACHE_PREFIX = 'workout_cache_';
    this.CACHE_DURATION = 24 * 60 * 60 * 1000;
  }

  /** @returns {boolean} True if dev=true in URL parameters */
  isDevMode() {
    return new URLSearchParams(window.location.search).get('dev') === 'true';
  }

  /** @returns {string} */
  getCacheKey(uid) {
    return `${this.CACHE_PREFIX}${uid}`;
  }

  /** @returns {boolean} True if valid cache exists */
  hasValidCache(uid) {
    if (this.isDevMode()) return false;
    try {
      const cached = localStorage.getItem(this.getCacheKey(uid));
      if (!cached) return false;
      const { timestamp } = JSON.parse(cached);
      if ((Date.now() - timestamp) >= this.CACHE_DURATION) {
        this.clearCache(uid);
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error checking cache:', error);
      this.clearCache(uid);
      return false;
    }
  }

  /** @returns {Array|null} */
  getCachedData(uid) {
    if (this.isDevMode()) return null;
    try {
      const cached = localStorage.getItem(this.getCacheKey(uid));
      if (!cached) return null;
      return JSON.parse(cached).data;
    } catch (error) {
      console.error('Error retrieving cached data:', error);
      this.clearCache(uid);
      return null;
    }
  }

  setCachedData(uid, workouts) {
    if (this.isDevMode()) return;
    try {
      localStorage.setItem(this.getCacheKey(uid), JSON.stringify({
        timestamp: Date.now(),
        data: workouts,
      }));
    } catch (error) {
      // localStorage full or unavailable — continue without caching
    }
  }

  clearCache(uid) {
    try {
      localStorage.removeItem(this.getCacheKey(uid));
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  /** @returns {Object} Cache info for debugging */
  getCacheInfo(uid) {
    try {
      const cached = localStorage.getItem(this.getCacheKey(uid));
      if (!cached) return { exists: false };
      const { timestamp, data } = JSON.parse(cached);
      const age = Date.now() - timestamp;
      return {
        exists: true,
        timestamp: new Date(timestamp).toISOString(),
        age: Math.floor(age / 1000 / 60),
        remainingTime: Math.floor((this.CACHE_DURATION - age) / 1000 / 60),
        workoutCount: data.length,
        isValid: age < this.CACHE_DURATION,
      };
    } catch (error) {
      return { exists: false, error: error.message };
    }
  }
}
