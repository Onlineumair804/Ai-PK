import { ref, get, set, push, serverTimestamp } from 'firebase/database';
import { auth, rtdb, isFirebaseConfigured } from '../lib/firebase';
import {
  DepositRequest,
  Plan,
  PlanPurchaseRequest,
  ReferralCommission,
  TaskItem,
  TaskSubmission,
  UserPlanPurchase,
  WalletTransaction,
  WithdrawalRequest,
} from '../types';
import { isSafeHttpUrl } from './adminService';

function assertSignedIn() {
  if (!isFirebaseConfigured || !auth || !rtdb) {
    throw new Error(
      'Firebase is not configured yet. Please add all VITE_FIREBASE_* environment variables.'
    );
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in first.');
  }
  return { currentUser, rtdb };
}

function toTimestampMs(val: number | string | undefined): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export async function fetchUserPurchases(uid: string): Promise<UserPlanPurchase[]> {
  if (!rtdb || !uid) return [];
  try {
    const snap = await get(ref(rtdb, `purchases/${uid}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, UserPlanPurchase>;
    return Object.entries(raw)
      .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
      .sort((a, b) => toTimestampMs(b.startDate) - toTimestampMs(a.startDate));
  } catch {
    return [];
  }
}

export async function fetchUserPurchaseRequests(
  uid: string
): Promise<PlanPurchaseRequest[]> {
  if (!rtdb || !uid) return [];
  try {
    const snap = await get(ref(rtdb, `purchaseRequests/${uid}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, PlanPurchaseRequest>;
    return Object.entries(raw)
      .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
      .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  } catch {
    return [];
  }
}

export async function submitPlanPurchaseRequest(
  plan: Plan,
  userName: string
): Promise<PlanPurchaseRequest> {
  const { currentUser, rtdb: db } = assertSignedIn();
  if (plan.active === false) {
    throw new Error('This plan is currently inactive and cannot be requested.');
  }

  const reqRef = push(ref(db, `purchaseRequests/${currentUser.uid}`));
  const id = reqRef.key!;
  const payload = {
    id,
    userId: currentUser.uid,
    userName: (userName || currentUser.displayName || 'AI PK EARN User').trim().slice(0, 100),
    planId: plan.id,
    planName: plan.name.slice(0, 100),
    price: Number(plan.price),
    durationDays: Number(plan.durationDays),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
  };

  await set(reqRef, payload);
  return {
    ...payload,
    createdAt: Date.now(),
  };
}

export async function fetchUserDeposits(uid: string): Promise<DepositRequest[]> {
  if (!rtdb || !uid) return [];
  try {
    const snap = await get(ref(rtdb, `deposits/${uid}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, DepositRequest>;
    return Object.entries(raw)
      .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
      .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  } catch {
    return [];
  }
}

export async function submitDepositRequest(input: {
  userName: string;
  userEmail: string;
  method: 'JazzCash' | 'Easypaisa';
  amount: number;
  transactionId: string;
  senderNumber: string;
  minDeposit: number;
  maxDeposit: number;
}): Promise<DepositRequest> {
  const { currentUser, rtdb: db } = assertSignedIn();

  const amount = Number(input.amount);
  const tid = input.transactionId.trim().toUpperCase();
  const senderNumber = input.senderNumber.trim();

  if (!Number.isFinite(amount) || amount < input.minDeposit) {
    throw new Error(`Minimum deposit amount is PKR ${input.minDeposit.toLocaleString()}.`);
  }
  if (input.maxDeposit > 0 && amount > input.maxDeposit) {
    throw new Error(`Maximum deposit amount is PKR ${input.maxDeposit.toLocaleString()}.`);
  }
  if (tid.length < 4 || tid.length > 64) {
    throw new Error('Transaction ID (TID) must be between 4 and 64 characters.');
  }
  if (senderNumber.length < 7 || senderNumber.length > 25) {
    throw new Error('Please enter a valid sender mobile number.');
  }

  const depRef = push(ref(db, `deposits/${currentUser.uid}`));
  const id = depRef.key!;
  const payload = {
    id,
    userId: currentUser.uid,
    userName: (input.userName || 'AI PK EARN User').trim().slice(0, 100),
    userEmail: (input.userEmail || currentUser.email || '').trim().slice(0, 254),
    method: input.method,
    amount,
    transactionId: tid,
    senderNumber,
    status: 'pending' as const,
    createdAt: serverTimestamp(),
  };

  await set(depRef, payload);
  return {
    ...payload,
    createdAt: Date.now(),
  };
}

export async function fetchUserWithdrawals(uid: string): Promise<WithdrawalRequest[]> {
  if (!rtdb || !uid) return [];
  try {
    const snap = await get(ref(rtdb, `withdrawals/${uid}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, WithdrawalRequest>;
    return Object.entries(raw)
      .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
      .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  } catch {
    return [];
  }
}

export async function submitWithdrawalRequest(input: {
  userName: string;
  method: 'JazzCash' | 'Easypaisa';
  accountName: string;
  accountNumber: string;
  amount: number;
  feePercent: number;
  minWithdrawal: number;
  maxWithdrawal: number;
  availableBalance: number;
}): Promise<WithdrawalRequest> {
  const { currentUser, rtdb: db } = assertSignedIn();

  const amount = Number(input.amount);
  const accountName = input.accountName.trim();
  const accountNumber = input.accountNumber.trim();

  if (!Number.isFinite(amount) || amount < input.minWithdrawal) {
    throw new Error(
      `Minimum withdrawal amount is PKR ${input.minWithdrawal.toLocaleString()}.`
    );
  }
  if (input.maxWithdrawal > 0 && amount > input.maxWithdrawal) {
    throw new Error(
      `Maximum withdrawal amount is PKR ${input.maxWithdrawal.toLocaleString()}.`
    );
  }
  if (amount > input.availableBalance) {
    throw new Error(
      `Insufficient available balance (PKR ${input.availableBalance.toLocaleString()}).`
    );
  }
  if (accountName.length < 2 || accountName.length > 100) {
    throw new Error('Account holder name must be between 2 and 100 characters.');
  }
  if (accountNumber.length < 7 || accountNumber.length > 25) {
    throw new Error('Please enter a valid JazzCash/Easypaisa account number.');
  }

  const fee = Number(((amount * Math.max(0, input.feePercent)) / 100).toFixed(2));
  const netAmount = Number((amount - fee).toFixed(2));

  const witRef = push(ref(db, `withdrawals/${currentUser.uid}`));
  const id = witRef.key!;
  const payload = {
    id,
    userId: currentUser.uid,
    userName: (input.userName || 'AI PK EARN User').trim().slice(0, 100),
    method: input.method,
    accountName,
    accountNumber,
    amount,
    fee,
    netAmount,
    status: 'pending' as const,
    createdAt: serverTimestamp(),
  };

  await set(witRef, payload);
  return {
    ...payload,
    createdAt: Date.now(),
  };
}

export async function fetchUserTaskSubmissions(uid: string): Promise<TaskSubmission[]> {
  if (!rtdb || !uid) return [];
  try {
    const snap = await get(ref(rtdb, `taskSubmissions/${uid}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, TaskSubmission>;
    return Object.entries(raw)
      .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
      .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  } catch {
    return [];
  }
}

/**
 * Deterministic daily submission key prevents duplicate task submissions on the same day
 * directly in Firebase Realtime Database security rules (!data.exists()).
 */
export function buildDailySubmissionKey(
  purchaseId: string,
  taskId: string,
  dateIso?: string
): string {
  const day = (dateIso || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
  const cleanPurchase = purchaseId.replace(/[^A-Za-z0-9_-]/g, '_');
  const cleanTask = taskId.replace(/[^A-Za-z0-9_-]/g, '_');
  return `${cleanPurchase}__${cleanTask}__${day}`;
}

export async function submitTaskForReview(input: {
  userName: string;
  purchaseId: string;
  task: TaskItem;
  proofText: string;
  proofUrl?: string;
}): Promise<TaskSubmission> {
  const { currentUser, rtdb: db } = assertSignedIn();
  if (input.task.active === false) {
    throw new Error('This task is currently disabled.');
  }
  const proofText = input.proofText.trim();
  const proofUrl = (input.proofUrl ?? '').trim();
  if (proofText.length > 500) {
    throw new Error('Submission notes must be 500 characters or fewer.');
  }
  if (!isSafeHttpUrl(proofUrl)) {
    throw new Error('Proof URL must start with https:// or http://.');
  }

  const submissionId = buildDailySubmissionKey(input.purchaseId, input.task.id);
  const subRef = ref(db, `taskSubmissions/${currentUser.uid}/${submissionId}`);
  const existing = await get(subRef);
  if (existing.exists()) {
    throw new Error(
      'You already submitted this task today. Duplicate submissions are blocked.'
    );
  }

  const payload: Record<string, unknown> = {
    id: submissionId,
    userId: currentUser.uid,
    userName: (input.userName || 'AI PK EARN User').trim().slice(0, 100),
    taskId: input.task.id,
    taskTitle: input.task.title.slice(0, 140),
    planId: input.task.planId,
    reward: Number(input.task.reward),
    status: 'pending',
    createdAt: serverTimestamp(),
  };
  if (proofText) payload.proofText = proofText;
  if (proofUrl) payload.proofUrl = proofUrl;

  await set(subRef, payload);
  return {
    id: submissionId,
    userId: currentUser.uid,
    userName: payload.userName as string,
    taskId: input.task.id,
    taskTitle: input.task.title,
    planId: input.task.planId,
    reward: Number(input.task.reward),
    proofText: proofText || undefined,
    proofUrl: proofUrl || undefined,
    status: 'pending',
    createdAt: Date.now(),
  };
}

export async function fetchUserTransactions(uid: string): Promise<WalletTransaction[]> {
  if (!rtdb || !uid) return [];
  try {
    const snap = await get(ref(rtdb, `transactions/${uid}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, WalletTransaction>;
    return Object.entries(raw)
      .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
      .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  } catch {
    return [];
  }
}

export async function fetchUserReferralCommissions(
  uid: string
): Promise<ReferralCommission[]> {
  if (!rtdb || !uid) return [];
  try {
    const snap = await get(ref(rtdb, `referralCommissions/${uid}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, ReferralCommission>;
    return Object.entries(raw)
      .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
      .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  } catch {
    return [];
  }
}
