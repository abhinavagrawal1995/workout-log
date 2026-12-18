export class NavigationManager {
  constructor(workoutRenderer, getUid, cacheManager) {
    this.workoutRenderer = workoutRenderer;
    this.getUid = getUid;
    this.cacheManager = cacheManager;
    this.setupEventListeners();
  }

  setupEventListeners() {
    const viewHistoryBtn = document.getElementById('view-history-btn');
    if (viewHistoryBtn) viewHistoryBtn.onclick = () => this.showPage('output-page');

    const backBtn = document.getElementById('back-to-input-btn');
    if (backBtn) backBtn.onclick = () => this.showPage('input-page');
  }

  showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    
    const urlParams = new URLSearchParams(window.location.search);
    if (pageId === 'output-page') {
      if (urlParams.has("uid")) {
        this.workoutRenderer.renderHistoryPublic(urlParams.get("uid"));
      } else {
        this.workoutRenderer.renderHistory();
        // Add cache controls for logged-in users in dev mode too
        this.addLoggedInCacheControls();
      }
    }
  }

  setupPublicView() {
    const publicUrlParams = new URLSearchParams(window.location.search);
    if (publicUrlParams.has("uid")) {
      const authSection = document.getElementById('auth-section');
      const appSection = document.getElementById('app-section');
      const logoutBtn = document.getElementById('logout-btn');
      const inputPage = document.getElementById("input-page");
      const backBtn = document.getElementById('back-to-input-btn');

      authSection.style.display = 'none';
      appSection.style.display = 'block';
      if (logoutBtn) logoutBtn.style.display = 'none';
      if (backBtn) backBtn.style.display = 'none';
      inputPage.style.display = 'none';
      
      // Add dev mode indicator
      this.addDevModeIndicator();
      
      // Add cache controls in dev mode
      this.addCacheControls(publicUrlParams.get("uid"));
      
      this.showPage("output-page");
    } else {
      // Add dev mode indicator for logged-in users too
      this.addDevModeIndicator();
    }
  }

  /**
   * Add dev mode indicator
   */
  addDevModeIndicator() {
    if (!this.cacheManager.isDevMode()) return;

    const indicator = document.createElement('div');
    indicator.className = 'dev-mode-indicator';
    indicator.innerHTML = '<i class="bi bi-bug me-1"></i>DEV MODE';
    document.body.appendChild(indicator);
  }

  /**
   * Add cache controls for logged-in users in dev mode
   */
  addLoggedInCacheControls() {
    if (!this.cacheManager.isDevMode()) return;

    const uid = this.getUid();
    if (uid) {
      this.addCacheControls(uid);
    }
  }

  /**
   * Add cache control buttons in dev mode
   * @param {string} uid - User ID for cache operations
   */
  addCacheControls(uid) {
    if (!this.cacheManager.isDevMode()) return;

    const navbar = document.querySelector('.navbar .container');
    if (!navbar) return;

    // Remove existing cache controls to avoid duplicates
    const existingControls = navbar.querySelector('.cache-controls');
    if (existingControls) {
      existingControls.remove();
    }

    // Create cache controls container
    const cacheControls = document.createElement('div');
    cacheControls.className = 'navbar-nav me-3 cache-controls';
    cacheControls.innerHTML = `
      <div class="btn-group" role="group">
        <button id="clear-cache-btn" class="btn btn-outline-light btn-sm" title="Clear cache for this user">
          <i class="bi bi-trash me-1"></i>Clear Cache
        </button>
        <button id="refresh-data-btn" class="btn btn-outline-light btn-sm" title="Refresh data (bypass cache)">
          <i class="bi bi-arrow-clockwise me-1"></i>Refresh
        </button>
      </div>
    `;

    // Insert before logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn && logoutBtn.parentNode) {
      logoutBtn.parentNode.insertBefore(cacheControls, logoutBtn);
    } else {
      navbar.appendChild(cacheControls);
    }

    // Setup event listeners
    document.getElementById('clear-cache-btn').onclick = () => {
      this.cacheManager.clearCache(uid);
      location.reload();
    };

    document.getElementById('refresh-data-btn').onclick = () => {
      // Add dev=true to URL and reload
      const url = new URL(window.location);
      url.searchParams.set('dev', 'true');
      window.location.href = url.toString();
    };
  }
}