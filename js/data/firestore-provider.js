/**
 * @fileoverview FirestoreProvider — DataProvider implementation backed by Firebase Firestore.
 * Extracted from workout-renderer.js and workout-logger.js.
 * @implements {DataProvider}
 */

import {
  auth,
  db,
  collection,
  getDocs,
  addDoc,
  doc,
  deleteDoc,
  setDoc,
  query,
  where,
} from "../../firebase-init.js";

export class FirestoreProvider {
  /** @type {boolean} */
  canDelete = true;

  /** @returns {string|null} */
  getUserId() {
    return auth.currentUser?.uid ?? null;
  }

  /** @returns {boolean} */
  isAuthenticated() {
    return auth.currentUser != null;
  }

  /**
   * @param {{ uid?: string, page?: number }} [opts]
   * @returns {Promise<import('../domain/interfaces.js').Workout[]>}
   */
  async getWorkouts({ uid, page } = {}) {
    const targetUid = uid ?? this.getUserId();
    if (!targetUid) return [];

    const snap = await getDocs(collection(db, "users", targetUid, "workouts"));
    if (snap.empty) return [];

    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  }

  /**
   * @param {string} workoutId
   * @returns {Promise<void>}
   */
  async deleteWorkout(workoutId) {
    const uid = this.getUserId();
    if (!uid) throw new Error("Not authenticated");
    await deleteDoc(doc(db, "users", uid, "workouts", workoutId));
  }

  /**
   * @param {Object} workout - partial Workout (no id field)
   * @returns {Promise<string>} new document ID
   */
  async saveWorkout(workout) {
    const uid = this.getUserId();
    if (!uid) throw new Error("Not authenticated");
    const ref = await addDoc(collection(db, "users", uid, "workouts"), workout);
    return ref.id;
  }

  /**
   * Creates a public sharing link entry for the current user.
   * @returns {Promise<void>}
   */
  async createShareLink() {
    const uid = this.getUserId();
    if (!uid) throw new Error("Not authenticated");
    await setDoc(doc(db, "publicLinks", uid), { created: new Date() });
  }

  /**
   * @param {string} date
   * @param {string} routineName
   * @returns {Promise<boolean>}
   */
  async hasDuplicate(date, routineName) {
    const uid = this.getUserId();
    if (!uid) return false;

    try {
      const q = query(
        collection(db, "users", uid, "workouts"),
        where("date", "==", date)
      );
      const snap = await getDocs(q);

      for (const d of snap.docs) {
        const data = d.data();
        const existing = data.routineName;
        if (existing === routineName) return true;
      }
      return false;
    } catch (error) {
      console.error("Error checking for duplicate workout:", error);
      return false;
    }
  }
}
