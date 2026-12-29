import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  User as FirebaseUser,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';

// Public Firebase Web App configuration for project "ai-pk-e2ca7"
// Authentication + Realtime Database ONLY (no Cloud Firestore, no Firebase Storage)
const firebaseConfig = {
  apiKey: 'AIzaSyCe3Sp34nlNQ-Yira1CsipX7vtoj6lTklA',
  authDomain: 'ai-pk-e2ca7.firebaseapp.com',
  databaseURL: 'https://ai-pk-e2ca7-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'ai-pk-e2ca7',
  messagingSenderId: '246480737601',
  appId: '1:246480737601:web:fbcbd87a4e5ae24c137dc0',
};

export const missingFirebaseEnvVars: string[] = [];
export const invalidFirebaseEnvVars: Array<{ key: string; reason: string }> = [];
export const isFirebaseConfigured = true;

// Single Firebase app initialization shared by Auth and Realtime Database
const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth: Auth = getAuth(app);

// Persist authentication state across browser reloads and tabs
const authPersistenceReady: Promise<void> = setPersistence(
  auth,
  browserLocalPersistence
).catch((err) => {
  console.error('Failed to configure Firebase auth persistence:', err);
});

/**
 * Waits for Firebase Auth persistence to finish restoring before checking auth.currentUser.
 * Eliminates false "Please sign in first." errors on mobile/PWA tabs.
 */
export async function waitForAuthUser(timeoutMs = 2500): Promise<FirebaseUser | null> {
  await authPersistenceReady;
  if (auth.currentUser) return auth.currentUser;

  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
    if (auth.currentUser) return auth.currentUser;
  }

  return new Promise<FirebaseUser | null>((resolve) => {
    let settled = false;
    const finish = (user: FirebaseUser | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsub();
      resolve(user);
    };
    const timer = setTimeout(() => finish(auth.currentUser), timeoutMs);
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) finish(fbUser);
    });
  });
}

const rtdb: Database = getDatabase(app);

export { app, auth, rtdb };
