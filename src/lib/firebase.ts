import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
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
  appId: '1:246480737601:web:fbcbd87a4e5ae24c137dc0"',
};

export const missingFirebaseEnvVars: string[] = [];
export const invalidFirebaseEnvVars: Array<{ key: string; reason: string }> = [];
export const isFirebaseConfigured = true;

// Single Firebase app initialization shared by Auth and Realtime Database
const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth: Auth = getAuth(app);

// Persist authentication state across browser reloads and tabs
void setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error('Failed to configure Firebase auth persistence:', err);
});

const rtdb: Database = getDatabase(app);

export { app, auth, rtdb };
