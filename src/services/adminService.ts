import {
  ref,
  get,
  set,
  update,
  remove,
  push,
  serverTimestamp,
} from 'firebase/database';
import { auth, rtdb, isFirebaseConfigured, waitForAuthUser } from '../lib/firebase';
import { checkIsAdmin, maskPhoneNumber } from './authService';
import {
  AdminAuditLog,
  AdminSettings,
  DepositRequest,
  Plan,
  ReferralCommission,
  TaskItem,
  TaskSubmission,
  UserAccountStatus,
  UserPlanPurchase,
  UserProfileRecord,
  WalletSummary,
  WalletTransaction,
  WithdrawalRequest,
} from '../types';

function assertAdminContext() {
  if (!isFirebaseConfigured || !auth || !rtdb) {
    throw new Error(
      'Firebase is not configured. Add all VITE_FIREBASE_* environment variables.'
    );
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Authentication required. Please sign in as an administrator.');
  }
  return { currentUser, rtdb };
}

async function requireVerifiedAdmin() {
  if (!isFirebaseConfigured || !auth || !rtdb) {
    throw new Error(
      'Firebase is not configured. Add all VITE_FIREBASE_* environment variables.'
    );
  }
  const currentUser = await waitForAuthUser();
  if (!currentUser) {
    throw new Error('Authentication required. Please sign in as an administrator.');
  }
  const ok = await checkIsAdmin(currentUser.uid);
  if (!ok) {
    throw new Error('Administrator authorization required for this action.');
  }
  return { currentUser, rtdb };
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeTidKey(rawTid: string): string {
  return rawTid
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '_');
}

async function writeAuditLog(
  action: string,
  targetType: AdminAuditLog['targetType'],
  targetId: string,
  details: string
): Promise<void> {
  const { currentUser, rtdb: db } = assertAdminContext();
  const actorEmail = currentUser.email ?? '';
  if (!actorEmail) return;
  const logRef = push(ref(db, 'adminAuditLogs'));
  await set(logRef, {
    actorUid: currentUser.uid,
    actorEmail,
    action: action.slice(0, 80),
    targetType,
    targetId: targetId.slice(0, 128),
    details: details.slice(0, 500),
    createdAt: serverTimestamp(),
  });
}

function flattenNestedMap<T extends { id?: string; userId?: string }>(
  raw: Record<string, Record<string, T>> | null
): T[] {
  if (!raw) return [];
  const items: T[] = [];
  for (const [uid, bucket] of Object.entries(raw)) {
    if (!bucket || typeof bucket !== 'object') continue;
    for (const [itemId, value] of Object.entries(bucket)) {
      if (!value || typeof value !== 'object') continue;
      items.push({
        ...value,
        id: value.id || itemId,
        userId: value.userId || uid,
      });
    }
  }
  return items;
}

function toTimestampMs(val: number | string | undefined): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

// ============================================================
// Dashboard Snapshot (real RTDB data only — zero fake records)
// ============================================================

export interface AdminDashboardData {
  users: UserProfileRecord[];
  statuses: Record<string, UserAccountStatus>;
  wallets: Record<string, WalletSummary>;
  deposits: DepositRequest[];
  withdrawals: WithdrawalRequest[];
  purchases: UserPlanPurchase[];
  transactions: WalletTransaction[];
  taskSubmissions: TaskSubmission[];
  referralCommissions: ReferralCommission[];
  plans: Plan[];
  tasks: TaskItem[];
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  const { rtdb: db } = await requireVerifiedAdmin();

  const [
    usersSnap,
    statusesSnap,
    walletsSnap,
    depositsSnap,
    withdrawalsSnap,
    purchasesSnap,
    txSnap,
    submissionsSnap,
    refSnap,
    plansSnap,
    tasksSnap,
  ] = await Promise.all([
    get(ref(db, 'users')),
    get(ref(db, 'accountStatus')),
    get(ref(db, 'wallets')),
    get(ref(db, 'deposits')),
    get(ref(db, 'withdrawals')),
    get(ref(db, 'purchases')),
    get(ref(db, 'transactions')),
    get(ref(db, 'taskSubmissions')),
    get(ref(db, 'referralCommissions')),
    get(ref(db, 'plans')),
    get(ref(db, 'tasks')),
  ]);

  const users: UserProfileRecord[] = usersSnap.exists()
    ? Object.values(usersSnap.val() as Record<string, UserProfileRecord>)
    : [];

  const statuses: Record<string, UserAccountStatus> = statusesSnap.exists()
    ? (statusesSnap.val() as Record<string, UserAccountStatus>)
    : {};

  const wallets: Record<string, WalletSummary> = walletsSnap.exists()
    ? (walletsSnap.val() as Record<string, WalletSummary>)
    : {};

  const deposits = flattenNestedMap<DepositRequest>(
    depositsSnap.exists()
      ? (depositsSnap.val() as Record<string, Record<string, DepositRequest>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const withdrawals = flattenNestedMap<WithdrawalRequest>(
    withdrawalsSnap.exists()
      ? (withdrawalsSnap.val() as Record<string, Record<string, WithdrawalRequest>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const purchases = flattenNestedMap<UserPlanPurchase>(
    purchasesSnap.exists()
      ? (purchasesSnap.val() as Record<string, Record<string, UserPlanPurchase>>)
      : null
  );

  const transactions = flattenNestedMap<WalletTransaction>(
    txSnap.exists()
      ? (txSnap.val() as Record<string, Record<string, WalletTransaction>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const taskSubmissions = flattenNestedMap<TaskSubmission>(
    submissionsSnap.exists()
      ? (submissionsSnap.val() as Record<string, Record<string, TaskSubmission>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const referralCommissions = flattenNestedMap<ReferralCommission>(
    refSnap.exists()
      ? (refSnap.val() as Record<string, Record<string, ReferralCommission>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));

  const plans: Plan[] = plansSnap.exists()
    ? Object.entries(plansSnap.val() as Record<string, Plan>).map(([id, p]) => ({
        ...p,
        id: p.id || id,
      }))
    : [];

  const tasks: TaskItem[] = tasksSnap.exists()
    ? Object.entries(tasksSnap.val() as Record<string, TaskItem>).map(([id, t]) => ({
        ...t,
        id: t.id || id,
      }))
    : [];

  return {
    users,
    statuses,
    wallets,
    deposits,
    withdrawals,
    purchases,
    transactions,
    taskSubmissions,
    referralCommissions,
    plans,
    tasks,
  };
}

// ============================================================
// User Management & Account Status (isolated from user profile)
// ============================================================

export interface AdminUserBundle {
  profile: UserProfileRecord;
  status: UserAccountStatus | null;
  wallet: WalletSummary;
}

export async function fetchAdminUsers(): Promise<AdminUserBundle[]> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const [usersSnap, statusesSnap, walletsSnap] = await Promise.all([
    get(ref(db, 'users')),
    get(ref(db, 'accountStatus')),
    get(ref(db, 'wallets')),
  ]);

  if (!usersSnap.exists()) return [];
  const rawUsers = usersSnap.val() as Record<string, UserProfileRecord>;
  const rawStatuses = statusesSnap.exists()
    ? (statusesSnap.val() as Record<string, UserAccountStatus>)
    : {};
  const rawWallets = walletsSnap.exists()
    ? (walletsSnap.val() as Record<string, WalletSummary>)
    : {};

  return Object.values(rawUsers)
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
    .map((profile) => {
      const w = rawWallets[profile.uid];
      return {
        profile,
        status: rawStatuses[profile.uid] ?? null,
        wallet: {
          balance: typeof w?.balance === 'number' ? w.balance : 0,
          pendingBalance: typeof w?.pendingBalance === 'number' ? w.pendingBalance : 0,
          totalEarnings: typeof w?.totalEarnings === 'number' ? w.totalEarnings : 0,
          totalDeposits: typeof w?.totalDeposits === 'number' ? w.totalDeposits : 0,
          totalWithdrawn: typeof w?.totalWithdrawn === 'number' ? w.totalWithdrawn : 0,
        },
      };
    });
}

export async function fetchUserTransactionsForAdmin(
  uid: string
): Promise<WalletTransaction[]> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const snap = await get(ref(db, `transactions/${uid}`));
  if (!snap.exists()) return [];
  const raw = snap.val() as Record<string, WalletTransaction>;
  return Object.entries(raw)
    .map(([id, tx]) => ({ ...tx, id: tx.id || id, userId: tx.userId || uid }))
    .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

export async function setUserAccountStatus(
  targetUid: string,
  status: 'active' | 'suspended',
  reason = ''
): Promise<void> {
  const { currentUser, rtdb: db } = await requireVerifiedAdmin();
  if (!targetUid) throw new Error('Invalid user UID.');
  if (targetUid === currentUser.uid && status === 'suspended') {
    throw new Error('You cannot suspend your own administrator account.');
  }

  const trimmedReason = reason.trim().slice(0, 240);
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid,
  };
  if (trimmedReason) payload.reason = trimmedReason;

  await set(ref(db, `accountStatus/${targetUid}`), payload);
  await writeAuditLog(
    status === 'suspended' ? 'SUSPEND_USER' : 'ACTIVATE_USER',
    'user_status',
    targetUid,
    trimmedReason
      ? `Set status to ${status}. Reason: ${trimmedReason}`
      : `Set status to ${status}.`
  );
}

// ============================================================
// Buy Plan Management (RTDB /plans)
// ============================================================

export async function fetchPlansFromRtdb(): Promise<Plan[]> {
  if (!rtdb) return [];
  const snap = await get(ref(rtdb, 'plans'));
  if (!snap.exists()) return [];
  const raw = snap.val() as Record<string, Plan>;
  return Object.entries(raw)
    .map(([id, p]) => ({ ...p, id: p.id || id }))
    .sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
}

export async function savePlanToRtdb(
  input: Omit<Plan, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<Plan> {
  const { rtdb: db } = await requireVerifiedAdmin();

  const name = input.name.trim();
  const description = (input.description ?? '').trim();
  const badge = (input.badge ?? '').trim();
  const price = Number(input.price);
  const durationDays = Math.floor(Number(input.durationDays));
  const dailyTasks = Math.floor(Number(input.dailyTasks));
  const taskReward = Number(input.taskReward ?? 0);

  if (name.length < 2 || name.length > 100) {
    throw new Error('Plan name must be between 2 and 100 characters.');
  }
  if (!Number.isFinite(price) || price <= 0 || price > 10000000) {
    throw new Error('Price must be greater than 0 and at most 10,000,000.');
  }
  if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 3650) {
    throw new Error('Duration must be between 1 and 3,650 days.');
  }
  if (!Number.isFinite(dailyTasks) || dailyTasks < 1 || dailyTasks > 100) {
    throw new Error('Daily task limit must be between 1 and 100.');
  }
  if (!Number.isFinite(taskReward) || taskReward < 0 || taskReward > 1000000) {
    throw new Error('Task reward must be 0 or greater.');
  }
  if (description.length > 600) {
    throw new Error('Description must be 600 characters or fewer.');
  }

  const dailyEarning = Number((dailyTasks * taskReward).toFixed(2));
  const totalProfit = Number((dailyEarning * durationDays).toFixed(2));

  const planRef = existingId ? ref(db, `plans/${existingId}`) : push(ref(db, 'plans'));
  const id = existingId || planRef.key!;
  const existingSnap = existingId ? await get(planRef) : null;
  const createdAtVal =
    existingSnap && existingSnap.exists()
      ? (existingSnap.val().createdAt as number | undefined) ?? Date.now()
      : serverTimestamp();

  const cleanFeatures = (input.features ?? [])
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 12);

  const payload: Record<string, unknown> = {
    id,
    name,
    price,
    durationDays,
    dailyTasks,
    taskReward,
    dailyEarning,
    totalProfit,
    description,
    active: input.active !== false,
    features:
      cleanFeatures.length > 0
        ? cleanFeatures
        : [`${dailyTasks} daily task${dailyTasks === 1 ? '' : 's'}`, `PKR ${taskReward} per task`],
    colorTheme: input.colorTheme || 'navy',
    createdAt: createdAtVal,
    updatedAt: serverTimestamp(),
  };

  if (badge) payload.badge = badge.slice(0, 40);

  await set(planRef, payload);
  await writeAuditLog(
    existingId ? 'UPDATE_PLAN' : 'CREATE_PLAN',
    'plan',
    id,
    `${existingId ? 'Updated' : 'Created'} plan "${name}" (PKR ${price}, ${durationDays}d, active=${payload.active}).`
  );

  return {
    id,
    name,
    price,
    durationDays,
    dailyTasks,
    taskReward,
    dailyEarning,
    totalProfit,
    description,
    active: payload.active as boolean,
    badge: badge || undefined,
    features: payload.features as string[],
    colorTheme: payload.colorTheme as Plan['colorTheme'],
    updatedAt: Date.now(),
  };
}

export async function togglePlanActiveInRtdb(plan: Plan): Promise<void> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const nextActive = !(plan.active !== false);
  await update(ref(db, `plans/${plan.id}`), {
    active: nextActive,
    updatedAt: serverTimestamp(),
  });
  await writeAuditLog(
    nextActive ? 'ACTIVATE_PLAN' : 'DEACTIVATE_PLAN',
    'plan',
    plan.id,
    `Set plan "${plan.name}" active=${nextActive}.`
  );
}

export async function deletePlanFromRtdb(plan: Plan): Promise<void> {
  const { rtdb: db } = await requireVerifiedAdmin();
  await remove(ref(db, `plans/${plan.id}`));
  await writeAuditLog('DELETE_PLAN', 'plan', plan.id, `Deleted plan "${plan.name}".`);
}

// ============================================================
// Task Management & Submission Reviews (RTDB /tasks, /taskSubmissions)
// ============================================================

export async function fetchTasksFromRtdb(): Promise<TaskItem[]> {
  if (!rtdb) return [];
  const snap = await get(ref(rtdb, 'tasks'));
  if (!snap.exists()) return [];
  const raw = snap.val() as Record<string, TaskItem>;
  return Object.entries(raw).map(([id, t]) => ({ ...t, id: t.id || id }));
}

export async function saveTaskToRtdb(
  input: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<TaskItem> {
  const { rtdb: db } = await requireVerifiedAdmin();

  const title = input.title.trim();
  const description = input.description.trim();
  const planId = input.planId.trim() || 'all';
  const reward = Number(input.reward);
  const dailyLimit = Math.floor(Number(input.dailyLimit ?? 1));
  const link = (input.link ?? '').trim();

  if (title.length < 2 || title.length > 140) {
    throw new Error('Task title must be between 2 and 140 characters.');
  }
  if (description.length < 2 || description.length > 600) {
    throw new Error('Task description must be between 2 and 600 characters.');
  }
  if (!Number.isFinite(reward) || reward < 0 || reward > 1000000) {
    throw new Error('Task reward must be 0 or greater.');
  }
  if (!Number.isFinite(dailyLimit) || dailyLimit < 1 || dailyLimit > 1000) {
    throw new Error('Daily limit must be between 1 and 1,000.');
  }
  if (!isSafeHttpUrl(link)) {
    throw new Error('Task link must start with https:// or http://.');
  }

  const taskRef = existingId ? ref(db, `tasks/${existingId}`) : push(ref(db, 'tasks'));
  const id = existingId || taskRef.key!;
  const existingSnap = existingId ? await get(taskRef) : null;
  const createdAtVal =
    existingSnap && existingSnap.exists()
      ? (existingSnap.val().createdAt as number | undefined) ?? Date.now()
      : serverTimestamp();

  const payload: Record<string, unknown> = {
    id,
    planId,
    title,
    description,
    reward,
    dailyLimit,
    active: input.active !== false,
    type: input.type,
    createdAt: createdAtVal,
    updatedAt: serverTimestamp(),
  };
  if (link) payload.link = link;

  await set(taskRef, payload);
  await writeAuditLog(
    existingId ? 'UPDATE_TASK' : 'CREATE_TASK',
    'task',
    id,
    `${existingId ? 'Updated' : 'Created'} task "${title}" (plan=${planId}, reward=PKR ${reward}, limit=${dailyLimit}).`
  );

  return {
    id,
    planId,
    title,
    description,
    reward,
    dailyLimit,
    active: payload.active as boolean,
    type: input.type,
    link: link || undefined,
    updatedAt: Date.now(),
  };
}

export async function toggleTaskActiveInRtdb(task: TaskItem): Promise<void> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const nextActive = !(task.active !== false);
  await update(ref(db, `tasks/${task.id}`), {
    active: nextActive,
    updatedAt: serverTimestamp(),
  });
  await writeAuditLog(
    nextActive ? 'ENABLE_TASK' : 'DISABLE_TASK',
    'task',
    task.id,
    `Set task "${task.title}" active=${nextActive}.`
  );
}

export async function deleteTaskFromRtdb(task: TaskItem): Promise<void> {
  const { rtdb: db } = await requireVerifiedAdmin();
  await remove(ref(db, `tasks/${task.id}`));
  await writeAuditLog('DELETE_TASK', 'task', task.id, `Deleted task "${task.title}".`);
}

export async function fetchTaskSubmissionsForAdmin(): Promise<TaskSubmission[]> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const snap = await get(ref(db, 'taskSubmissions'));
  return flattenNestedMap<TaskSubmission>(
    snap.exists()
      ? (snap.val() as Record<string, Record<string, TaskSubmission>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

export async function reviewTaskSubmission(
  submission: TaskSubmission,
  decision: 'approved' | 'rejected',
  rejectReason = ''
): Promise<void> {
  const { currentUser, rtdb: db } = await requireVerifiedAdmin();
  const subRef = ref(db, `taskSubmissions/${submission.userId}/${submission.id}`);
  const snap = await get(subRef);
  if (!snap.exists()) {
    throw new Error('Task submission record not found.');
  }
  const latest = snap.val() as TaskSubmission;
  if (latest.status !== 'pending') {
    throw new Error(`Submission was already ${latest.status}. Duplicate reviews are blocked.`);
  }

  if (decision === 'approved') {
    const reward = Number(latest.reward ?? 0);
    const walletSnap = await get(ref(db, `wallets/${submission.userId}`));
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

    const txRef = push(ref(db, `transactions/${submission.userId}`));
    const txId = txRef.key!;

    const updates: Record<string, unknown> = {
      [`taskSubmissions/${submission.userId}/${submission.id}/status`]: 'approved',
      [`taskSubmissions/${submission.userId}/${submission.id}/reviewedAt`]: serverTimestamp(),
      [`taskSubmissions/${submission.userId}/${submission.id}/reviewedBy`]: currentUser.uid,
      [`wallets/${submission.userId}`]: {
        balance: Number((oldBalance + reward).toFixed(2)),
        pendingBalance: oldPending,
        totalEarnings: Number((oldEarnings + reward).toFixed(2)),
        totalDeposits: oldDeposits,
        totalWithdrawn: oldWithdrawn,
        updatedAt: serverTimestamp(),
      },
      [`transactions/${submission.userId}/${txId}`]: {
        id: txId,
        userId: submission.userId,
        userName: (latest.userName || submission.userName || 'AI PK EARN User').slice(0, 100),
        type: 'task_reward',
        direction: 'credit',
        amount: reward,
        description: `Approved task reward: ${latest.taskTitle}`.slice(0, 240),
        referenceId: submission.id,
        status: 'completed',
        createdAt: serverTimestamp(),
      },
    };
    await update(ref(db), updates);
  } else {
    const payload: Record<string, unknown> = {
      status: 'rejected',
      reviewedAt: serverTimestamp(),
      reviewedBy: currentUser.uid,
    };
    if (rejectReason.trim()) {
      payload.rejectReason = rejectReason.trim().slice(0, 240);
    }
    await update(subRef, payload);
  }

  await writeAuditLog(
    decision === 'approved' ? 'APPROVE_TASK_SUBMISSION' : 'REJECT_TASK_SUBMISSION',
    'task_submission',
    submission.id,
    decision === 'approved'
      ? `Approved "${submission.taskTitle}" (${submission.userId}) and credited PKR ${Number(latest.reward ?? 0).toLocaleString()}.`
      : `Rejected submission for "${submission.taskTitle}" (${submission.userId}).`
  );
}

// ============================================================
// Deposit & Withdrawal Review (duplicate-protected, wallet server-only)
// ============================================================

export async function fetchDepositsForAdmin(): Promise<DepositRequest[]> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const snap = await get(ref(db, 'deposits'));
  return flattenNestedMap<DepositRequest>(
    snap.exists()
      ? (snap.val() as Record<string, Record<string, DepositRequest>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

export async function reviewDepositRequest(
  deposit: DepositRequest,
  decision: 'approved' | 'rejected',
  rejectReason = ''
): Promise<{ commissionsPaidCount: number; commissionsTotal: number; warnings: string[] }> {
  const { currentUser, rtdb: db } = await requireVerifiedAdmin();
  const depRef = ref(db, `deposits/${deposit.userId}/${deposit.id}`);
  const snap = await get(depRef);
  if (!snap.exists()) {
    throw new Error('Deposit request no longer exists.');
  }
  const latest = snap.val() as DepositRequest;
  if (latest.status !== 'pending') {
    throw new Error(
      `Deposit is already ${latest.status}. Duplicate approvals or changes are blocked.`
    );
  }

  let commissionsPaidCount = 0;
  let commissionsTotal = 0;
  const warnings: string[] = [];

  if (decision === 'approved') {
    const tidKey = normalizeTidKey(latest.transactionId);
    if (!tidKey) {
      throw new Error('Deposit has an invalid Transaction ID.');
    }
    const tidRef = ref(db, `usedTransactionIds/${tidKey}`);
    const tidSnap = await get(tidRef);
    if (tidSnap.exists()) {
      throw new Error(
        `Transaction ID "${latest.transactionId}" was already approved for another deposit.`
      );
    }

    const amount = Number(latest.amount);
    const walletSnap = await get(ref(db, `wallets/${deposit.userId}`));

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

    const txRef = push(ref(db, `transactions/${deposit.userId}`));
    const txId = txRef.key!;

    // 1. Atomically reserve TID, mark deposit approved, credit depositor wallet, and append ledger tx.
    // Kept separate from referral history/team index writes so unpublished rules on new nodes never block approvals.
    const coreUpdates: Record<string, unknown> = {
      [`usedTransactionIds/${tidKey}`]: {
        depositId: deposit.id,
        userId: deposit.userId,
        approvedBy: currentUser.uid,
        approvedAt: serverTimestamp(),
      },
      [`deposits/${deposit.userId}/${deposit.id}/status`]: 'approved',
      [`deposits/${deposit.userId}/${deposit.id}/reviewedAt`]: serverTimestamp(),
      [`deposits/${deposit.userId}/${deposit.id}/reviewedBy`]: currentUser.uid,
      [`wallets/${deposit.userId}`]: {
        balance: Number((oldBalance + amount).toFixed(2)),
        pendingBalance: oldPending,
        totalEarnings: oldEarnings,
        totalDeposits: Number((oldDeposits + amount).toFixed(2)),
        totalWithdrawn: oldWithdrawn,
        updatedAt: serverTimestamp(),
      },
      [`transactions/${deposit.userId}/${txId}`]: {
        id: txId,
        userId: deposit.userId,
        userName: (latest.userName || deposit.userName || 'AI PK EARN User').slice(0, 100),
        type: 'deposit',
        direction: 'credit',
        amount,
        description: `Approved ${latest.method} deposit (TID: ${latest.transactionId})`.slice(0, 240),
        referenceId: deposit.id,
        status: 'completed',
        createdAt: serverTimestamp(),
      },
    };

    await update(ref(db), coreUpdates);

    // 2. 3-Level Referral Commission distribution + My Team index (never rolls back approved deposit)
    try {
      const [usersSnap, settingsSnap] = await Promise.all([
        get(ref(db, 'users')),
        get(ref(db, 'settings')),
      ]);

      if (usersSnap.exists()) {
        const allUsers = usersSnap.val() as Record<string, UserProfileRecord>;
        const depositorProfile = allUsers[deposit.userId];
        const directRefCode = (depositorProfile?.referredBy || '').trim().toUpperCase();

        // Sync depositor into direct referrer's My Team index (non-blocking)
        if (
          depositorProfile &&
          directRefCode &&
          depositorProfile.referralCode &&
          depositorProfile.referralCode.trim().toUpperCase() !== directRefCode
        ) {
          try {
            const joinedAtVal =
              typeof depositorProfile.createdAt === 'number' && depositorProfile.createdAt > 0
                ? depositorProfile.createdAt
                : serverTimestamp();
            await set(ref(db, `referrals/${directRefCode}/${deposit.userId}`), {
              uid: deposit.userId,
              name: (depositorProfile.name || latest.userName || 'Member').trim().slice(0, 100),
              referralCode: depositorProfile.referralCode.trim().toUpperCase(),
              referredBy: directRefCode,
              phoneMasked: depositorProfile.phone ? maskPhoneNumber(depositorProfile.phone) : '',
              joinedAt: joinedAtVal,
            });
          } catch {
            warnings.push(
              'My Team index (/referrals) skipped — publish updated database.rules.json to enable live team list.'
            );
          }
        }

        if (settingsSnap.exists()) {
          const liveSettings = settingsSnap.val() as Partial<AdminSettings>;
          const levelRates: Array<{ level: 1 | 2 | 3; rate: number }> = [
            { level: 1, rate: Number(liveSettings.level1Commission ?? 0) },
            { level: 2, rate: Number(liveSettings.level2Commission ?? 0) },
            { level: 3, rate: Number(liveSettings.level3Commission ?? 0) },
          ];

          const byCode = new Map<string, UserProfileRecord>();
          for (const [uidKey, profile] of Object.entries(allUsers)) {
            if (!profile || typeof profile !== 'object') continue;
            const code = (profile.referralCode || '').trim().toUpperCase();
            if (code) {
              byCode.set(code, { ...profile, uid: profile.uid || uidKey });
            }
          }

          const visited = new Set<string>([deposit.userId]);
          let nextRefCode = directRefCode;
          let commissionLogFailed = false;

          for (const { level, rate } of levelRates) {
            if (!nextRefCode) break;
            const referrer = byCode.get(nextRefCode);
            if (!referrer || !referrer.uid || visited.has(referrer.uid)) break;
            visited.add(referrer.uid);

            const commAmount =
              Number.isFinite(rate) && rate > 0
                ? Number(((amount * Math.min(rate, 50)) / 100).toFixed(2))
                : 0;

            if (commAmount > 0) {
              const refWalletSnap = await get(ref(db, `wallets/${referrer.uid}`));
              const rw = refWalletSnap.exists()
                ? (refWalletSnap.val() as Partial<WalletSummary>)
                : {};
              const rBalance = typeof rw.balance === 'number' ? rw.balance : 0;
              const rPending = typeof rw.pendingBalance === 'number' ? rw.pendingBalance : 0;
              const rEarnings = typeof rw.totalEarnings === 'number' ? rw.totalEarnings : 0;
              const rDeposits = typeof rw.totalDeposits === 'number' ? rw.totalDeposits : 0;
              const rWithdrawn = typeof rw.totalWithdrawn === 'number' ? rw.totalWithdrawn : 0;

              const refTxRef = push(ref(db, `transactions/${referrer.uid}`));
              const refTxId = refTxRef.key!;
              const fromName = (
                latest.userName ||
                depositorProfile?.name ||
                deposit.userName ||
                'Member'
              ).slice(0, 100);
              const sourceText = `Level ${level} (${rate}%) deposit by ${fromName} (TID: ${latest.transactionId})`.slice(
                0,
                200
              );

              // Credit referrer wallet & transaction ledger first (uses existing rules)
              await update(ref(db), {
                [`wallets/${referrer.uid}`]: {
                  balance: Number((rBalance + commAmount).toFixed(2)),
                  pendingBalance: rPending,
                  totalEarnings: Number((rEarnings + commAmount).toFixed(2)),
                  totalDeposits: rDeposits,
                  totalWithdrawn: rWithdrawn,
                  updatedAt: serverTimestamp(),
                },
                [`transactions/${referrer.uid}/${refTxId}`]: {
                  id: refTxId,
                  userId: referrer.uid,
                  userName: (referrer.name || 'AI PK EARN User').slice(0, 100),
                  type: 'referral_commission',
                  direction: 'credit',
                  amount: commAmount,
                  description: `Referral L${level} commission from ${fromName} (TID: ${latest.transactionId})`.slice(
                    0,
                    240
                  ),
                  referenceId: deposit.id,
                  status: 'completed',
                  createdAt: serverTimestamp(),
                },
              });

              commissionsPaidCount += 1;
              commissionsTotal = Number((commissionsTotal + commAmount).toFixed(2));

              // Also append to /referralCommissions (non-blocking if rules aren't republished yet)
              try {
                const commRef = push(ref(db, `referralCommissions/${referrer.uid}`));
                const commId = commRef.key!;
                await set(commRef, {
                  id: commId,
                  userId: referrer.uid,
                  fromUserId: deposit.userId,
                  fromUserName: fromName,
                  level,
                  amount: commAmount,
                  source: sourceText,
                  createdAt: serverTimestamp(),
                });
              } catch {
                commissionLogFailed = true;
              }
            }

            nextRefCode = (referrer.referredBy || '').trim().toUpperCase();
          }

          if (commissionLogFailed) {
            warnings.push(
              'Referral wallet credit succeeded, but /referralCommissions history log needs updated database.rules.json published.'
            );
          }
        }
      }
    } catch {
      warnings.push(
        'Deposit approved and wallet credited. Referral bonus step hit a database rule error.'
      );
    }
  } else {
    const updates: Record<string, unknown> = {
      status: 'rejected',
      reviewedAt: serverTimestamp(),
      reviewedBy: currentUser.uid,
    };
    if (rejectReason.trim()) {
      updates.rejectReason = rejectReason.trim().slice(0, 240);
    }
    await update(depRef, updates);
  }

  try {
    await writeAuditLog(
      decision === 'approved' ? 'APPROVE_DEPOSIT' : 'REJECT_DEPOSIT',
      'deposit',
      deposit.id,
      decision === 'approved'
        ? `Approved deposit TID ${latest.transactionId} and credited PKR ${latest.amount} to user ${deposit.userId}.${commissionsPaidCount > 0 ? ` Paid ${commissionsPaidCount} referral commission(s) totaling PKR ${commissionsTotal}.` : ''}`
        : `Rejected deposit TID ${latest.transactionId} (PKR ${latest.amount}, user ${deposit.userId}).`
    );
  } catch {
    // Non-blocking audit log error
  }

  return { commissionsPaidCount, commissionsTotal, warnings };
}

/**
 * Allows a verified administrator to manually credit a custom reward/bonus to any user's wallet.
 */
export async function giveAdminRewardToUser(
  targetUser: { uid: string; name: string; email?: string },
  amountInput: number,
  reasonInput: string
): Promise<WalletSummary> {
  const { rtdb: db } = await requireVerifiedAdmin();
  if (!targetUser.uid) {
    throw new Error('Invalid target user.');
  }
  const amount = Number(amountInput);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
    throw new Error('Reward amount must be greater than 0 and at most PKR 10,000,000.');
  }
  const note = reasonInput.trim() || 'Admin bonus reward';

  const walletSnap = await get(ref(db, `wallets/${targetUser.uid}`));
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

  const nextWallet: WalletSummary = {
    balance: Number((oldBalance + amount).toFixed(2)),
    pendingBalance: oldPending,
    totalEarnings: Number((oldEarnings + amount).toFixed(2)),
    totalDeposits: oldDeposits,
    totalWithdrawn: oldWithdrawn,
  };

  const txRef = push(ref(db, `transactions/${targetUser.uid}`));
  const txId = txRef.key!;

  const updates: Record<string, unknown> = {
    [`wallets/${targetUser.uid}`]: {
      ...nextWallet,
      updatedAt: serverTimestamp(),
    },
    [`transactions/${targetUser.uid}/${txId}`]: {
      id: txId,
      userId: targetUser.uid,
      userName: (targetUser.name || 'AI PK EARN User').slice(0, 100),
      type: 'adjustment',
      direction: 'credit',
      amount: Number(amount.toFixed(2)),
      description: note.slice(0, 240),
      referenceId: txId,
      status: 'completed',
      createdAt: serverTimestamp(),
    },
  };
  await update(ref(db), updates);

  await writeAuditLog(
    'ADMIN_GIVE_REWARD',
    'wallet_reward',
    targetUser.uid,
    `Credited PKR ${amount.toLocaleString()} reward to ${targetUser.email || targetUser.uid}. Note: ${note}`
  );

  return nextWallet;
}

export async function fetchWithdrawalsForAdmin(): Promise<WithdrawalRequest[]> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const snap = await get(ref(db, 'withdrawals'));
  return flattenNestedMap<WithdrawalRequest>(
    snap.exists()
      ? (snap.val() as Record<string, Record<string, WithdrawalRequest>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

export async function reviewWithdrawalRequest(
  withdrawal: WithdrawalRequest,
  decision: 'approved' | 'rejected',
  rejectReason = ''
): Promise<{ deductedAmount: number; newBalance: number | null }> {
  const { currentUser, rtdb: db } = await requireVerifiedAdmin();
  const witRef = ref(db, `withdrawals/${withdrawal.userId}/${withdrawal.id}`);
  const snap = await get(witRef);
  if (!snap.exists()) {
    throw new Error('Withdrawal request no longer exists.');
  }
  const latest = snap.val() as WithdrawalRequest;
  if (latest.status !== 'pending') {
    throw new Error(
      `Withdrawal is already ${latest.status}. Duplicate payout approvals are blocked.`
    );
  }

  let deductedAmount = 0;
  let newBalance: number | null = null;

  if (decision === 'approved') {
    const amount = Number(latest.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Withdrawal has an invalid amount.');
    }

    const [walletSnap, txSnap] = await Promise.all([
      get(ref(db, `wallets/${withdrawal.userId}`)),
      get(ref(db, `transactions/${withdrawal.userId}`)),
    ]);

    const existingTxs = txSnap.exists()
      ? (Object.values(txSnap.val() as Record<string, WalletTransaction>) || [])
      : [];
    const alreadyDebited = existingTxs.some(
      (tx) =>
        tx &&
        tx.type === 'withdrawal' &&
        tx.direction === 'debit' &&
        tx.referenceId === withdrawal.id
    );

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

    const updates: Record<string, unknown> = {
      [`withdrawals/${withdrawal.userId}/${withdrawal.id}/status`]: 'approved',
      [`withdrawals/${withdrawal.userId}/${withdrawal.id}/reviewedAt`]: serverTimestamp(),
      [`withdrawals/${withdrawal.userId}/${withdrawal.id}/reviewedBy`]: currentUser.uid,
    };

    if (!alreadyDebited) {
      if (oldBalance < amount) {
        throw new Error(
          `Insufficient wallet balance for this withdrawal. User balance is PKR ${oldBalance.toLocaleString()}, requested PKR ${amount.toLocaleString()}.`
        );
      }
      const nextBalance = Number((oldBalance - amount).toFixed(2));
      const nextWithdrawn = Number((oldWithdrawn + amount).toFixed(2));
      const txRef = push(ref(db, `transactions/${withdrawal.userId}`));
      const txId = txRef.key!;
      const netDisplay =
        typeof latest.netAmount === 'number' ? latest.netAmount : amount;

      updates[`wallets/${withdrawal.userId}`] = {
        balance: nextBalance,
        pendingBalance: oldPending,
        totalEarnings: oldEarnings,
        totalDeposits: oldDeposits,
        totalWithdrawn: nextWithdrawn,
        updatedAt: serverTimestamp(),
      };
      updates[`transactions/${withdrawal.userId}/${txId}`] = {
        id: txId,
        userId: withdrawal.userId,
        userName: (latest.userName || withdrawal.userName || 'AI PK EARN User').slice(0, 100),
        type: 'withdrawal',
        direction: 'debit',
        amount,
        description: `Approved ${latest.method} withdrawal to ${latest.accountNumber} (Net: PKR ${netDisplay.toLocaleString()})`.slice(
          0,
          240
        ),
        referenceId: withdrawal.id,
        status: 'completed',
        createdAt: serverTimestamp(),
      };

      deductedAmount = amount;
      newBalance = nextBalance;
    } else {
      newBalance = oldBalance;
    }

    await update(ref(db), updates);
  } else {
    const updates: Record<string, unknown> = {
      status: 'rejected',
      reviewedAt: serverTimestamp(),
      reviewedBy: currentUser.uid,
    };
    if (rejectReason.trim()) {
      updates.rejectReason = rejectReason.trim().slice(0, 240);
    }
    await update(witRef, updates);
  }

  try {
    await writeAuditLog(
      decision === 'approved' ? 'APPROVE_WITHDRAWAL' : 'REJECT_WITHDRAWAL',
      'withdrawal',
      withdrawal.id,
      decision === 'approved'
        ? `Approved withdrawal of PKR ${latest.amount} (${latest.method} ${latest.accountNumber}, user ${withdrawal.userId}).${deductedAmount > 0 ? ` Deducted PKR ${deductedAmount} from wallet (new balance: PKR ${newBalance ?? 0}).` : ''}`
        : `Rejected withdrawal of PKR ${latest.amount} (${latest.method} ${latest.accountNumber}, user ${withdrawal.userId}).`
    );
  } catch {
    // Non-blocking audit log error
  }

  return { deductedAmount, newBalance };
}

export async function markWithdrawalPaid(
  withdrawal: WithdrawalRequest,
  payoutReference = ''
): Promise<{ deductedAmount: number; newBalance: number | null }> {
  const { currentUser, rtdb: db } = await requireVerifiedAdmin();
  const witRef = ref(db, `withdrawals/${withdrawal.userId}/${withdrawal.id}`);
  const snap = await get(witRef);
  if (!snap.exists()) {
    throw new Error('Withdrawal request no longer exists.');
  }
  const latest = snap.val() as WithdrawalRequest;
  if (latest.status !== 'approved') {
    throw new Error(
      `Only approved withdrawals can be marked paid (current status: ${latest.status}).`
    );
  }

  const trimmedRef = payoutReference.trim().slice(0, 80);
  const amount = Number(latest.amount);
  let deductedAmount = 0;
  let newBalance: number | null = null;

  const updates: Record<string, unknown> = {
    [`withdrawals/${withdrawal.userId}/${withdrawal.id}/status`]: 'paid',
    [`withdrawals/${withdrawal.userId}/${withdrawal.id}/paidAt`]: serverTimestamp(),
    [`withdrawals/${withdrawal.userId}/${withdrawal.id}/paidBy`]: currentUser.uid,
  };
  if (trimmedRef) {
    updates[`withdrawals/${withdrawal.userId}/${withdrawal.id}/payoutReference`] = trimmedRef;
  }

  // Handle legacy approved withdrawals created before balance deduction was added on approve.
  // Skips debit if already debited when approved (prevents double-deduction).
  const [walletSnap, txSnap] = await Promise.all([
    get(ref(db, `wallets/${withdrawal.userId}`)),
    get(ref(db, `transactions/${withdrawal.userId}`)),
  ]);
  const existingTxs = txSnap.exists()
    ? (Object.values(txSnap.val() as Record<string, WalletTransaction>) || [])
    : [];
  const alreadyDebited = existingTxs.some(
    (tx) =>
      tx &&
      tx.type === 'withdrawal' &&
      tx.direction === 'debit' &&
      tx.referenceId === withdrawal.id
  );

  if (!alreadyDebited && Number.isFinite(amount) && amount > 0) {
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

    if (oldBalance < amount) {
      throw new Error(
        `Insufficient wallet balance to finalize this withdrawal. User balance is PKR ${oldBalance.toLocaleString()}, withdrawal is PKR ${amount.toLocaleString()}.`
      );
    }

    const nextBalance = Number((oldBalance - amount).toFixed(2));
    const nextWithdrawn = Number((oldWithdrawn + amount).toFixed(2));
    const txRef = push(ref(db, `transactions/${withdrawal.userId}`));
    const txId = txRef.key!;
    const netDisplay = typeof latest.netAmount === 'number' ? latest.netAmount : amount;

    updates[`wallets/${withdrawal.userId}`] = {
      balance: nextBalance,
      pendingBalance: oldPending,
      totalEarnings: oldEarnings,
      totalDeposits: oldDeposits,
      totalWithdrawn: nextWithdrawn,
      updatedAt: serverTimestamp(),
    };
    updates[`transactions/${withdrawal.userId}/${txId}`] = {
      id: txId,
      userId: withdrawal.userId,
      userName: (latest.userName || withdrawal.userName || 'AI PK EARN User').slice(0, 100),
      type: 'withdrawal',
      direction: 'debit',
      amount,
      description: `Paid ${latest.method} withdrawal to ${latest.accountNumber} (Net: PKR ${netDisplay.toLocaleString()})${trimmedRef ? ` • Ref: ${trimmedRef}` : ''}`.slice(
        0,
        240
      ),
      referenceId: withdrawal.id,
      status: 'completed',
      createdAt: serverTimestamp(),
    };

    deductedAmount = amount;
    newBalance = nextBalance;
  }

  await update(ref(db), updates);

  try {
    await writeAuditLog(
      'MARK_WITHDRAWAL_PAID',
      'withdrawal',
      withdrawal.id,
      `Marked withdrawal of PKR ${latest.amount} (${latest.method} ${latest.accountNumber}, user ${withdrawal.userId}) as paid.${trimmedRef ? ` Ref: ${trimmedRef}` : ''}${deductedAmount > 0 ? ` Deducted PKR ${deductedAmount} (new balance: PKR ${newBalance ?? 0}).` : ''}`
    );
  } catch {
    // Non-blocking audit log error
  }

  return { deductedAmount, newBalance };
}

// ============================================================
// Referral Commissions & Settings
// ============================================================

export async function fetchReferralCommissionsForAdmin(): Promise<ReferralCommission[]> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const snap = await get(ref(db, 'referralCommissions'));
  return flattenNestedMap<ReferralCommission>(
    snap.exists()
      ? (snap.val() as Record<string, Record<string, ReferralCommission>>)
      : null
  ).sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

/**
 * Backfills /referrals/{referredBy}/{uid} from existing /users profiles so
 * users who joined before the My Team index was added immediately appear under their referrer.
 */
export async function syncAllReferralsIndexForAdmin(): Promise<{ syncedCount: number }> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const usersSnap = await get(ref(db, 'users'));
  if (!usersSnap.exists()) return { syncedCount: 0 };

  const allUsers = usersSnap.val() as Record<string, UserProfileRecord>;
  const updates: Record<string, unknown> = {};
  let syncedCount = 0;

  for (const [uidKey, profile] of Object.entries(allUsers)) {
    if (!profile || typeof profile !== 'object') continue;
    const uid = profile.uid || uidKey;
    const referredBy = (profile.referredBy || '').trim().toUpperCase();
    const referralCode = (profile.referralCode || '').trim().toUpperCase();
    if (!referredBy || !referralCode || referredBy === referralCode) continue;

    const joinedAtVal =
      typeof profile.createdAt === 'number' && profile.createdAt > 0
        ? profile.createdAt
        : serverTimestamp();

    updates[`referrals/${referredBy}/${uid}`] = {
      uid,
      name: (profile.name || 'Member').trim().slice(0, 100),
      referralCode,
      referredBy,
      phoneMasked: profile.phone ? maskPhoneNumber(profile.phone) : '',
      joinedAt: joinedAtVal,
    };
    syncedCount += 1;
  }

  if (syncedCount > 0) {
    await update(ref(db), updates);
    await writeAuditLog(
      'SYNC_REFERRAL_TEAM_INDEX',
      'referral_settings',
      'referrals',
      `Synced ${syncedCount} referred member(s) into /referrals for My Team.`
    );
  }

  return { syncedCount };
}

export async function fetchSettingsFromRtdb(): Promise<AdminSettings | null> {
  if (!rtdb) return null;
  const snap = await get(ref(rtdb, 'settings'));
  if (!snap.exists()) return null;
  return snap.val() as AdminSettings;
}

export async function saveSettingsToRtdb(
  next: AdminSettings,
  auditTarget: 'website_settings' | 'referral_settings' = 'website_settings'
): Promise<AdminSettings> {
  const { currentUser, rtdb: db } = await requireVerifiedAdmin();

  const siteName = (next.siteName ?? 'AI PK EARN').trim();
  const logoUrl = (next.logoUrl ?? '').trim();
  const whatsappGroup = (next.whatsappGroup ?? '').trim();
  const telegramChannel = (next.telegramChannel ?? '').trim();
  const supportEmail = (next.supportEmail ?? '').trim();
  const minWithdrawal = Number(next.minWithdrawal);
  const maxWithdrawal = Number(next.maxWithdrawal ?? 0);
  const minDeposit = Number(next.minDeposit ?? 0);
  const maxDeposit = Number(next.maxDeposit ?? 0);
  const withdrawalFeePercent = Number(next.withdrawalFeePercent ?? 0);
  const level1Commission = Number(next.level1Commission);
  const level2Commission = Number(next.level2Commission);
  const level3Commission = Number(next.level3Commission);

  if (siteName.length < 2 || siteName.length > 80) {
    throw new Error('Website name must be between 2 and 80 characters.');
  }
  if (!isSafeHttpUrl(logoUrl)) {
    throw new Error('Logo URL must start with https:// or http://.');
  }
  if (!isSafeHttpUrl(whatsappGroup) || !isSafeHttpUrl(telegramChannel)) {
    throw new Error('Support links must start with https:// or http://.');
  }
  if (!Number.isFinite(minWithdrawal) || minWithdrawal < 0) {
    throw new Error('Minimum withdrawal must be 0 or greater.');
  }
  if (!Number.isFinite(maxWithdrawal) || maxWithdrawal < 0) {
    throw new Error('Maximum withdrawal must be 0 or greater.');
  }
  if (maxWithdrawal > 0 && maxWithdrawal < minWithdrawal) {
    throw new Error('Maximum withdrawal must be greater than or equal to minimum withdrawal.');
  }
  if (!Number.isFinite(minDeposit) || minDeposit < 0) {
    throw new Error('Minimum deposit must be 0 or greater.');
  }
  if (!Number.isFinite(maxDeposit) || maxDeposit < 0) {
    throw new Error('Maximum deposit must be 0 or greater.');
  }
  if (maxDeposit > 0 && maxDeposit < minDeposit) {
    throw new Error('Maximum deposit must be greater than or equal to minimum deposit.');
  }
  if (
    !Number.isFinite(withdrawalFeePercent) ||
    withdrawalFeePercent < 0 ||
    withdrawalFeePercent > 50
  ) {
    throw new Error('Withdrawal fee must be between 0% and 50%.');
  }
  if (
    level1Commission < 0 ||
    level1Commission > 50 ||
    level2Commission < 0 ||
    level2Commission > 50 ||
    level3Commission < 0 ||
    level3Commission > 50
  ) {
    throw new Error('Each referral commission level must be between 0% and 50%.');
  }

  const payload = {
    siteName,
    logoUrl,
    minWithdrawal,
    maxWithdrawal,
    minDeposit,
    maxDeposit,
    withdrawalFeePercent,
    jazzCashAccount: next.jazzCashAccount.trim().slice(0, 40),
    jazzCashName: next.jazzCashName.trim().slice(0, 100),
    easypaisaAccount: next.easypaisaAccount.trim().slice(0, 40),
    easypaisaName: next.easypaisaName.trim().slice(0, 100),
    whatsappGroup: whatsappGroup.slice(0, 500),
    telegramChannel: telegramChannel.slice(0, 500),
    supportEmail: supportEmail.slice(0, 254),
    level1Commission,
    level2Commission,
    level3Commission,
    maintenanceMode: Boolean(next.maintenanceMode),
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid,
  };

  await set(ref(db, 'settings'), payload);
  await writeAuditLog(
    auditTarget === 'referral_settings'
      ? 'UPDATE_REFERRAL_SETTINGS'
      : 'UPDATE_WEBSITE_SETTINGS',
    auditTarget,
    'settings',
    auditTarget === 'referral_settings'
      ? `Updated referral rates L1=${level1Commission}%, L2=${level2Commission}%, L3=${level3Commission}%.`
      : `Updated settings (site=${siteName}, dep=${minDeposit}-${maxDeposit}, wit=${minWithdrawal}-${maxWithdrawal}, maintenance=${payload.maintenanceMode}).`
  );

  return {
    ...payload,
    updatedAt: Date.now(),
  };
}

// ============================================================
// Audit Logs (admin-only append-only log)
// ============================================================

export async function fetchAdminAuditLogs(): Promise<AdminAuditLog[]> {
  const { rtdb: db } = await requireVerifiedAdmin();
  const snap = await get(ref(db, 'adminAuditLogs'));
  if (!snap.exists()) return [];
  const raw = snap.val() as Record<string, Omit<AdminAuditLog, 'id'>>;
  return Object.entries(raw)
    .map(([id, entry]) => ({ ...entry, id }))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}
