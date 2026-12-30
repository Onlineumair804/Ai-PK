import { ref, get, set, update, push, serverTimestamp } from 'firebase/database';
import { auth, rtdb, isFirebaseConfigured, waitForAuthUser } from '../lib/firebase';
import {
  DepositRequest,
  Plan,
  PlanPurchaseRequest,
  ReferralCommission,
  TaskItem,
  TaskSubmission,
  TeamMemberRecord,
  UserPlanPurchase,
  WalletSummary,
  WalletTransaction,
  WithdrawalRequest,
} from '../types';
import { isSafeHttpUrl } from './adminService';

async function assertSignedIn() {
  if (!isFirebaseConfigured || !auth || !rtdb) {
    throw new Error(
      'Firebase is not configured yet. Please add all VITE_FIREBASE_* environment variables.'
    );
  }
  const currentUser = await waitForAuthUser();
  if (!currentUser) {
    throw new Error('Your session expired. Please sign in again and retry.');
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
  const { currentUser, rtdb: db } = await assertSignedIn();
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

/**
 * Purchases and immediately activates a plan using the user's real RTDB wallet balance.
 * Strictly blocks purchase when balance < plan.price (also enforced by RTDB security rules).
 */
export async function purchasePlanWithBalance(
  plan: Plan,
  _userName: string
): Promise<{ purchase: UserPlanPurchase; wallet: WalletSummary; transaction: WalletTransaction }> {
  const { currentUser, rtdb: db } = await assertSignedIn();
  if (plan.active === false) {
    throw new Error('This plan is currently inactive and cannot be purchased.');
  }

  // Verify live plan from RTDB so price matches security rules
  const planSnap = await get(ref(db, `plans/${plan.id}`));
  if (!planSnap.exists()) {
    throw new Error(
      'This plan is not yet saved in the database. Please ask the administrator to add active plans in the Admin Panel.'
    );
  }
  const livePlan = planSnap.val() as Plan;
  if (livePlan.active === false) {
    throw new Error('This plan is currently inactive.');
  }
  const price = Number(livePlan.price);
  const durationDays = Number(livePlan.durationDays || 30);

  // Check real wallet balance and pending withdrawal reservations from RTDB
  const [walletSnap, withdrawalsSnap] = await Promise.all([
    get(ref(db, `wallets/${currentUser.uid}`)),
    get(ref(db, `withdrawals/${currentUser.uid}`)),
  ]);
  const existingWallet = walletSnap.exists()
    ? (walletSnap.val() as Partial<WalletSummary>)
    : {};
  const oldBalance = typeof existingWallet.balance === 'number' ? existingWallet.balance : 0;
  const oldPending =
    typeof existingWallet.pendingBalance === 'number' ? existingWallet.pendingBalance : 0;
  const oldEarnings =
    typeof existingWallet.totalEarnings === 'number' ? existingWallet.totalEarnings : 0;
  const oldDeposits =
    typeof existingWallet.totalDeposits === 'number' ? existingWallet.totalDeposits : 0;
  const oldWithdrawn =
    typeof existingWallet.totalWithdrawn === 'number' ? existingWallet.totalWithdrawn : 0;

  let pendingWithdrawalTotal = 0;
  if (withdrawalsSnap.exists()) {
    const rawWithdrawals = withdrawalsSnap.val() as Record<string, Partial<WithdrawalRequest>>;
    for (const w of Object.values(rawWithdrawals)) {
      if (w && w.status === 'pending' && typeof w.amount === 'number' && w.amount > 0) {
        pendingWithdrawalTotal += w.amount;
      }
    }
  }
  const availableAfterPending = Number(
    Math.max(0, oldBalance - pendingWithdrawalTotal).toFixed(2)
  );

  if (availableAfterPending < price) {
    const needed = Number((price - availableAfterPending).toFixed(2));
    throw new Error(
      pendingWithdrawalTotal > 0
        ? `Insufficient available balance. PKR ${pendingWithdrawalTotal.toLocaleString()} is reserved for pending withdrawal(s), leaving PKR ${availableAfterPending.toLocaleString()} available. Please deposit PKR ${needed.toLocaleString()} more.`
        : `No sufficient balance. Plan "${livePlan.name}" costs PKR ${price.toLocaleString()}, your balance is PKR ${oldBalance.toLocaleString()}. Please deposit PKR ${needed.toLocaleString()} more.`
    );
  }

  const purchaseRef = push(ref(db, `purchases/${currentUser.uid}`));
  const purchaseId = purchaseRef.key!;
  const txRef = push(ref(db, `transactions/${currentUser.uid}`));
  const txId = txRef.key!;

  const nowMs = Date.now();
  const expiryMs = nowMs + durationDays * 24 * 60 * 60 * 1000;

  const purchaseRecord: UserPlanPurchase = {
    id: purchaseId,
    userId: currentUser.uid,
    planId: livePlan.id || plan.id,
    planName: livePlan.name.slice(0, 100),
    pricePaid: price,
    dailyTasks: Number(livePlan.dailyTasks || 1),
    dailyEarning: Number(livePlan.dailyEarning || 0),
    startDate: nowMs,
    expiryDate: expiryMs,
    status: 'active',
    tasksCompletedToday: 0,
    lastTaskDate: '',
  };

  const nextWallet: WalletSummary = {
    balance: Number((oldBalance - price).toFixed(2)),
    pendingBalance: oldPending,
    totalEarnings: oldEarnings,
    totalDeposits: oldDeposits,
    totalWithdrawn: oldWithdrawn,
  };

  const txRecord: WalletTransaction = {
    id: txId,
    userId: currentUser.uid,
    type: 'plan_purchase',
    direction: 'debit',
    amount: price,
    description: `Purchased plan: ${livePlan.name}`.slice(0, 240),
    referenceId: purchaseId,
    status: 'completed',
    createdAt: nowMs,
  };

  const updates: Record<string, unknown> = {
    [`purchases/${currentUser.uid}/${purchaseId}`]: purchaseRecord,
    [`wallets/${currentUser.uid}`]: {
      ...nextWallet,
      lastPlanId: livePlan.id || plan.id,
      lastPurchaseId: purchaseId,
      updatedAt: serverTimestamp(),
    },
    [`transactions/${currentUser.uid}/${txId}`]: {
      ...txRecord,
      createdAt: serverTimestamp(),
    },
  };

  await update(ref(db), updates);
  return { purchase: purchaseRecord, wallet: nextWallet, transaction: txRecord };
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
  const { currentUser, rtdb: db } = await assertSignedIn();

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
  const { currentUser, rtdb: db } = await assertSignedIn();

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

  // Verify live wallet balance and reserve already-pending withdrawal amounts
  const [liveWalletSnap, existingWithdrawalsSnap] = await Promise.all([
    get(ref(db, `wallets/${currentUser.uid}`)),
    get(ref(db, `withdrawals/${currentUser.uid}`)),
  ]);
  const liveWallet = liveWalletSnap.exists()
    ? (liveWalletSnap.val() as Partial<WalletSummary>)
    : {};
  const liveBalance = typeof liveWallet.balance === 'number' ? liveWallet.balance : 0;

  let pendingWithdrawalTotal = 0;
  const nowMs = Date.now();
  if (existingWithdrawalsSnap.exists()) {
    const rawWithdrawals = existingWithdrawalsSnap.val() as Record<string, Partial<WithdrawalRequest>>;
    for (const w of Object.values(rawWithdrawals)) {
      if (!w || w.status !== 'pending') continue;
      if (typeof w.amount === 'number' && w.amount > 0) {
        pendingWithdrawalTotal += w.amount;
      }
      const createdMs = toTimestampMs(w.createdAt);
      const isRecentDuplicate =
        createdMs > 0 &&
        Math.abs(nowMs - createdMs) < 60_000 &&
        w.method === input.method &&
        (w.accountNumber || '').trim() === accountNumber &&
        Number(w.amount) === amount;
      if (isRecentDuplicate) {
        throw new Error(
          `Duplicate request blocked. You already submitted a pending withdrawal of PKR ${amount.toLocaleString()} to ${accountNumber}. Please wait for approval.`
        );
      }
    }
  }
  const availableAfterPending = Number(
    Math.max(0, liveBalance - pendingWithdrawalTotal).toFixed(2)
  );
  if (amount > availableAfterPending) {
    throw new Error(
      pendingWithdrawalTotal > 0
        ? `Insufficient available balance. Balance is PKR ${liveBalance.toLocaleString()} with PKR ${pendingWithdrawalTotal.toLocaleString()} pending (available: PKR ${availableAfterPending.toLocaleString()}).`
        : `Insufficient available balance (PKR ${liveBalance.toLocaleString()}).`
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
  const { currentUser, rtdb: db } = await assertSignedIn();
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
      'You already completed this task today. Come back tomorrow for the next claim.'
    );
  }

  // Verify live active task & reward from RTDB so reward matches security rules
  const taskSnap = await get(ref(db, `tasks/${input.task.id}`));
  if (!taskSnap.exists()) {
    throw new Error(
      'This task is not yet saved in the database. Please ask the administrator to add active tasks in the Admin Panel.'
    );
  }
  const liveTask = taskSnap.val() as TaskItem;
  if (liveTask.active === false) {
    throw new Error('This task is currently disabled.');
  }
  const reward = Number(liveTask.reward ?? 0);

  // Verify user has an active purchase matching this purchaseId
  const purchaseSnap = await get(ref(db, `purchases/${currentUser.uid}/${input.purchaseId}`));
  if (!purchaseSnap.exists() || purchaseSnap.val()?.status !== 'active') {
    throw new Error('An active purchased plan is required to complete this task.');
  }

  const walletSnap = await get(ref(db, `wallets/${currentUser.uid}`));
  const existingWallet = walletSnap.exists()
    ? (walletSnap.val() as Partial<WalletSummary>)
    : {};
  const oldBalance = typeof existingWallet.balance === 'number' ? existingWallet.balance : 0;
  const oldPending =
    typeof existingWallet.pendingBalance === 'number' ? existingWallet.pendingBalance : 0;
  const oldEarnings =
    typeof existingWallet.totalEarnings === 'number' ? existingWallet.totalEarnings : 0;
  const oldDeposits =
    typeof existingWallet.totalDeposits === 'number' ? existingWallet.totalDeposits : 0;
  const oldWithdrawn =
    typeof existingWallet.totalWithdrawn === 'number' ? existingWallet.totalWithdrawn : 0;

  const txRef = push(ref(db, `transactions/${currentUser.uid}`));
  const txId = txRef.key!;

  const payload: Record<string, unknown> = {
    id: submissionId,
    userId: currentUser.uid,
    userName: (input.userName || 'AI PK EARN User').trim().slice(0, 100),
    taskId: input.task.id,
    taskTitle: (liveTask.title || input.task.title).slice(0, 140),
    planId: liveTask.planId || input.task.planId,
    purchaseId: input.purchaseId,
    reward,
    status: 'approved',
    createdAt: serverTimestamp(),
  };
  if (proofText) payload.proofText = proofText;
  if (proofUrl) payload.proofUrl = proofUrl;

  const nextWallet: WalletSummary = {
    balance: Number((oldBalance + reward).toFixed(2)),
    pendingBalance: oldPending,
    totalEarnings: Number((oldEarnings + reward).toFixed(2)),
    totalDeposits: oldDeposits,
    totalWithdrawn: oldWithdrawn,
  };

  const updates: Record<string, unknown> = {
    [`taskSubmissions/${currentUser.uid}/${submissionId}`]: payload,
    [`wallets/${currentUser.uid}`]: {
      ...nextWallet,
      lastTaskId: input.task.id,
      lastTaskSubmissionId: submissionId,
      updatedAt: serverTimestamp(),
    },
    [`transactions/${currentUser.uid}/${txId}`]: {
      id: txId,
      userId: currentUser.uid,
      userName: payload.userName,
      type: 'task_reward',
      direction: 'credit',
      amount: reward,
      description: `Task reward: ${liveTask.title || input.task.title}`.slice(0, 240),
      referenceId: submissionId,
      status: 'completed',
      createdAt: serverTimestamp(),
    },
  };

  await update(ref(db), updates);

  return {
    id: submissionId,
    userId: currentUser.uid,
    userName: payload.userName as string,
    taskId: input.task.id,
    taskTitle: liveTask.title || input.task.title,
    planId: liveTask.planId || input.task.planId,
    purchaseId: input.purchaseId,
    reward,
    proofText: proofText || undefined,
    proofUrl: proofUrl || undefined,
    status: 'approved',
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

export async function fetchUserTeamMembers(
  referralCode: string
): Promise<TeamMemberRecord[]> {
  const cleanCode = referralCode.trim().toUpperCase();
  if (!rtdb || !cleanCode) return [];
  try {
    const snap = await get(ref(rtdb, `referrals/${cleanCode}`));
    if (!snap.exists()) return [];
    const raw = snap.val() as Record<string, TeamMemberRecord>;
    return Object.entries(raw)
      .map(([uidKey, item]) => ({
        ...item,
        uid: item.uid || uidKey,
        referredBy: item.referredBy || cleanCode,
        level: 1 as const,
      }))
      .sort((a, b) => toTimestampMs(b.joinedAt) - toTimestampMs(a.joinedAt));
  } catch {
    return [];
  }
}
