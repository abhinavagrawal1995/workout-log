import { AuthManager } from './auth.js';
import { WorkoutRenderer } from './workout-renderer.js';
import { NavigationManager } from './navigation.js';
import { SharingManager } from './sharing.js';
import { WorkoutLogger } from './workout-logger.js';
import { FirestoreProvider } from './data/firestore-provider.js';
import { CacheManager } from './cache-manager.js';

class App {
  constructor() {
    this.init();
  }

  init() {
    const dataProvider = new FirestoreProvider();
    const cacheManager = new CacheManager();

    this.workoutRenderer = new WorkoutRenderer(dataProvider, cacheManager);
    this.navigationManager = new NavigationManager(this.workoutRenderer, () => dataProvider.getUserId(), cacheManager);
    this.authManager = new AuthManager();
    this.sharingManager = new SharingManager(dataProvider);
    this.workoutLogger = new WorkoutLogger(dataProvider, this.navigationManager, cacheManager);

    this.authManager.initAuthStateListener();
    this.navigationManager.setupPublicView();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new App());
} else {
  new App();
}
