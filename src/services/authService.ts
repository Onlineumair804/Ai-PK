import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { ref, get, set, update, serverTimestamp } from 'firebase/database';
import { auth, rtdb, isFirebaseConfigured } from '../lib/firebase';
import { UserProfileRecord, WalletSummary } from '../types';

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  referredBy?: string;
}

const REFERRAL_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Generates an uppercase referral code matching the RTDB rule /^AIPK[A-Z0-9]{6}$/. */
export function generateReferralCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += REFERRAL_CHARS[bytes[i] % REFERRAL_CHARS.length];
  }
  return `AIPK${suffix}`;
}

/** Masks middle digits so referrers recognize invitees without exposing full phone numbers. */
export function maskPhoneNumber(phone: string): string {
  const cleaned = phone.trim();
  if (cleaned.length <= 6) return cleaned;
  const prefix = cleaned.slice(0, 4);
  const suffix = cleaned.slice(-3);
  return `${prefix}${'*'.repeat(Math.max(3, cleaned.length - 7))}${suffix}`.slice(0, 25);
}

function assertConfigured() {
  if (!isFirebaseConfigured || !auth || !rtdb) {
    throw new Error(
      'Firebase is not configured yet. Please add all VITE_FIREBASE_* environment variables.'
    );
  }
  return { auth, rtdb };
}

/**
 * Registers a new ordinary user with Firebase Email/Password Auth and
 * saves their non-privileged profile record under /users/{uid} in Realtime Database.
 * Never assigns admin privileges or fake wallet balances.
 */
export async function registerUser(payload: RegisterPayload): Promise<UserProfileRecord> {
  const { auth: fbAuth, rtdb: fbDb } = assertConfigured();

  const name = payload.name.trim();
  const email = payload.email.trim();
  const phone = payload.phone.trim();
  const referredBy = payload.referredBy?.trim().toUpperCase();

  if (name.length < 2 || name.length > 100) {
    throw new Error('Full name must be between 2 and 100 characters.');
  }
  if (phone.length < 7 || phone.length > 20) {
    throw new Error('Please enter a valid phone number (7 to 20 characters).');
  }
  if (payload.password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  if (referredBy && (referredBy.length < 4 || referredBy.length > 32)) {
    throw new Error('Referral code must be between 4 and 32 characters.');
  }

  const credential = await createUserWithEmailAndPassword(fbAuth, email, payload.password);
  const fbUser = credential.user;

  await updateProfile(fbUser, { displayName: name });

  // Use the exact email stored on the Firebase Auth token so RTDB email rule passes
  const canonicalEmail = fbUser.email ?? email.toLowerCase();
  const referralCode = generateReferralCode();

  if (referredBy && referredBy === referralCode) {
    throw new Error('Self-referrals are not allowed.');
  }

  const profileWritePayload: Record<string, unknown> = {
    uid: fbUser.uid,
    name,
    email: canonicalEmail,
    phone,
    referralCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (referredBy) {
    profileWritePayload.referredBy = referredBy;
  }

  await set(ref(fbDb, `users/${fbUser.uid}`), profileWritePayload);

  // Record minimal team index under /referrals/{referredBy}/{uid} so referrer sees them in My Team.
  // Non-blocking so registration still succeeds if updated rules have not been republished yet.
  if (referredBy) {
    try {
      await set(ref(fbDb, `referrals/${referredBy}/${fbUser.uid}`), {
        uid: fbUser.uid,
        name,
        referralCode,
        referredBy,
        phoneMasked: maskPhoneNumber(phone),
        joinedAt: serverTimestamp(),
      });
    } catch {
      // Can be backfilled by admin via Sync Team Index once rules are published
    }
  }

  const savedProfile = await fetchUserProfile(fbUser.uid);
  if (!savedProfile) {
    return {
      uid: fbUser.uid,
      name,
      email: canonicalEmail,
      phone,
      referralCode,
      ...(referredBy ? { referredBy } : {}),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }
  return savedProfile;
}

/**
 * Signs in an ordinary user with Firebase Email/Password Auth.
 */
export async function loginUser(email: string, password: string): Promise<FirebaseUser> {
  const { auth: fbAuth } = assertConfigured();
  const credential = await signInWithEmailAndPassword(fbAuth, email.trim(), password);
  return credential.user;
}

export interface AdminCheckResult {
  isAdmin: boolean;
  permissionDenied: boolean;
}

/**
 * Checks /admins/{uid} and reports whether a failure was caused by
 * Realtime Database PERMISSION_DENIED (unpublished rules) vs a missing/false entry.
 */
export async function checkAdminAccessDetail(uid: string): Promise<AdminCheckResult> {
  if (!rtdb || !uid) return { isAdmin: false, permissionDenied: false };
  try {
    const snap = await get(ref(rtdb, `admins/${uid}`));
    return {
      isAdmin: snap.exists() && snap.val() === true,
      permissionDenied: false,
    };
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: string }).code)
        : '';
    const message = err instanceof Error ? err.message : String(err ?? '');
    const denied =
      code.toUpperCase().includes('PERMISSION_DENIED') ||
      message.toLowerCase().includes('permission denied');
    return { isAdmin: false, permissionDenied: denied };
  }
}

/**
 * Separate admin authentication flow: signs in via Firebase Email/Password Auth
 * and verifies that /admins/{uid} is true in Realtime Database.
 * If verification fails, the account is immediately signed out.
 */
export async function loginAdmin(email: string, password: string): Promise<FirebaseUser> {
  const { auth: fbAuth } = assertConfigured();
  const credential = await signInWithEmailAndPassword(fbAuth, email.trim(), password);
  const check = await checkAdminAccessDetail(credential.user.uid);
  if (!check.isAdmin) {
    const uid = credential.user.uid;
    await signOut(fbAuth);
    if (check.permissionDenied) {
      throw new Error(
        `Database permission denied while checking admin privileges for UID ${uid}. Please publish database.rules.json in Firebase Console -> Realtime Database -> Rules and verify /admins/${uid} is set to true.`
      );
    }
    throw new Error(
      `Access denied. This account (UID: ${uid}) is not authorized in Realtime Database at /admins/${uid}: true.`
    );
  }
  return credential.user;
}

/**
 * Signs out the currently authenticated user.
 */
export async function logoutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

/**
 * Subscribes to persistent Firebase Authentication state changes.
 */
export function subscribeToAuthState(
  callback: (firebaseUser: FirebaseUser | null) => void
): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

/**
 * Checks whether the given user UID has an explicit admin entry at /admins/{uid}.
 * Users cannot write to /admins/{uid}; entries can only be added in Firebase Console
 * or via trusted server-side Admin SDK.
 */
export async function checkIsAdmin(uid: string): Promise<boolean> {
  const result = await checkAdminAccessDetail(uid);
  return result.isAdmin;
}

/**
 * Reads the authenticated user's profile from /users/{uid}.
 */
export async function fetchUserProfile(uid: string): Promise<UserProfileRecord | null> {
  if (!rtdb || !uid) return null;
  const snap = await get(ref(rtdb, `users/${uid}`));
  if (!snap.exists()) return null;
  return snap.val() as UserProfileRecord;
}

/**
 * Updates only safe, user-editable profile fields (name and phone).
 * Server-enforced rules block modifying uid, email, referralCode, createdAt, or adding role/balance fields.
 */
export async function updateUserProfile(
  uid: string,
  updates: { name: string; phone: string }
): Promise<void> {
  const { auth: fbAuth, rtdb: fbDb } = assertConfigured();
  if (!fbAuth.currentUser || fbAuth.currentUser.uid !== uid) {
    throw new Error('Unauthorized profile update.');
  }

  const name = updates.name.trim();
  const phone = updates.phone.trim();

  if (name.length < 2 || name.length > 100) {
    throw new Error('Full name must be between 2 and 100 characters.');
  }
  if (phone.length < 7 || phone.length > 20) {
    throw new Error('Please enter a valid phone number.');
  }

  await update(ref(fbDb, `users/${uid}`), {
    name,
    phone,
    updatedAt: serverTimestamp(),
  });
  await updateProfile(fbAuth.currentUser, { displayName: name });
}

/**
 * Reads wallet summary strictly read-only from /wallets/{uid}.
 * Returns zeros if no server-managed wallet record exists yet.
 */
export async function fetchWalletSummary(uid: string): Promise<WalletSummary> {
  const emptyWallet: WalletSummary = {
    balance: 0,
    pendingBalance: 0,
    totalEarnings: 0,
    totalDeposits: 0,
    totalWithdrawn: 0,
  };
  if (!rtdb || !uid) return emptyWallet;
  try {
    const snap = await get(ref(rtdb, `wallets/${uid}`));
    if (!snap.exists()) return emptyWallet;
    const data = snap.val() as Partial<WalletSummary>;
    return {
      balance: typeof data.balance === 'number' ? data.balance : 0,
      pendingBalance: typeof data.pendingBalance === 'number' ? data.pendingBalance : 0,
      totalEarnings: typeof data.totalEarnings === 'number' ? data.totalEarnings : 0,
      totalDeposits: typeof data.totalDeposits === 'number' ? data.totalDeposits : 0,
      totalWithdrawn: typeof data.totalWithdrawn === 'number' ? data.totalWithdrawn : 0,
    };
  } catch {
    return emptyWallet;
  }
}

/**
 * Admin-only helper to load user profiles from /users in Realtime Database.
 * Server rules reject this call for non-admin accounts.
 */
export async function fetchAllUserProfilesForAdmin(): Promise<UserProfileRecord[]> {
  if (!rtdb) return [];
  const snap = await get(ref(rtdb, 'users'));
  if (!snap.exists()) return [];
  const raw = snap.val() as Record<string, UserProfileRecord>;
  return Object.values(raw).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

/**
 * Maps Firebase Auth and RTDB errors into clean, user-friendly messages.
 */
export function getAuthErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: string }).code);
    switch (code) {
      case 'auth/email-already-in-use':
        return 'This email address is already registered. Please sign in instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use at least 6 characters.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';
      case 'auth/api-key-not-valid':
      case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      case 'auth/invalid-api-key':
        return 'Firebase rejected VITE_FIREBASE_API_KEY. Verify the exact Web App apiKey in Firebase Console (Project Settings -> Your Apps -> Web App), remove any quotes/spaces, and check HTTP referrer restrictions in Google Cloud Credentials.';
      case 'auth/unauthorized-domain':
        return 'This domain is not authorized in Firebase Authentication. Add your app domain under Firebase Console -> Authentication -> Settings -> Authorized domains.';
      case 'auth/configuration-not-found':
        return 'Firebase Authentication is not initialized for this project. Enable Email/Password sign-in in Firebase Console -> Authentication.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled in your Firebase Console yet.';
      case 'PERMISSION_DENIED':
        return 'Database permission denied. Please verify your Realtime Database security rules.';
      default:
        break;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Authentication failed. Please try again.';
}
