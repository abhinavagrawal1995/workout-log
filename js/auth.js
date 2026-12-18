import { auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from '../firebase-init.js';

const AUTH_ERRORS = {
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
};

export class AuthManager {
  constructor() {
    this.authSection = document.getElementById('auth-section');
    this.appSection = document.getElementById('app-section');
    this.errorEl = document.getElementById('auth-error');
    this.loginBtn = document.getElementById('login-btn');
    this.signupBtn = document.getElementById('signup-btn');
    this.setupEventListeners();
  }

  setupEventListeners() {
    if (this.loginBtn) this.loginBtn.onclick = () => this.login();
    if (this.signupBtn) this.signupBtn.onclick = () => this.signup();

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.onclick = () => this.logout();

    const passwordField = document.getElementById('password');
    if (passwordField) {
      passwordField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.login();
      });
    }
  }

  clearError() {
    this.errorEl.textContent = '';
    this.errorEl.classList.add('d-none');
  }

  showError(err) {
    const code = err.code || '';
    this.errorEl.textContent = AUTH_ERRORS[code] || 'Something went wrong. Please try again.';
    this.errorEl.classList.remove('d-none');
  }

  setLoading(loading) {
    this.loginBtn.disabled = loading;
    this.signupBtn.disabled = loading;
    this.loginBtn.innerHTML = loading
      ? '<span class="spinner-border spinner-border-sm me-2"></span>Logging in...'
      : '<i class="bi bi-box-arrow-in-right me-2"></i>Log In';
  }

  #validate() {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    this.clearError();

    if (!email) {
      this.errorEl.textContent = 'Please enter your email address.';
      this.errorEl.classList.remove('d-none');
      return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorEl.textContent = 'Please enter a valid email address.';
      this.errorEl.classList.remove('d-none');
      return null;
    }
    if (!password) {
      this.errorEl.textContent = 'Please enter your password.';
      this.errorEl.classList.remove('d-none');
      return null;
    }
    if (password.length < 6) {
      this.errorEl.textContent = 'Password must be at least 6 characters.';
      this.errorEl.classList.remove('d-none');
      return null;
    }
    return { email, password };
  }

  async signup() {
    const creds = this.#validate();
    if (!creds) return;
    this.setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, creds.email, creds.password);
    } catch (err) {
      this.showError(err);
    } finally {
      this.setLoading(false);
    }
  }

  async login() {
    const creds = this.#validate();
    if (!creds) return;
    this.setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, creds.email, creds.password);
    } catch (err) {
      this.showError(err);
    } finally {
      this.setLoading(false);
    }
  }

  logout() {
    signOut(auth);
  }

  initAuthStateListener() {
    onAuthStateChanged(auth, (user) => {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has("uid")) return;
      
      if (user) {
        this.authSection.style.display = 'none';
        this.appSection.style.display = 'block';
      } else {
        this.authSection.style.display = 'block';
        this.appSection.style.display = 'none';
      }
    });
  }
}
