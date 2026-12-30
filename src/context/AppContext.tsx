import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  Plan,
  UserPlanPurchase,
  PlanPurchaseRequest,
  TaskItem,
  TaskSubmission,
  DepositRequest,
  WithdrawalRequest,
  WalletTransaction,
  ReferralCommission,
  TeamMemberRecord,
  AdminSettings,
} from '../types';
import { INITIAL_PLANS, INITIAL_TASKS, INITIAL_SETTINGS } from '../mockData';
import {
  subscribeToAuthState,
  fetchUserProfile,
  fetchWalletSummary,
  checkIsAdmin,
  logoutUser,
  updateUserProfile,
} from '../services/authService';
import {
  fetchPlansFromRtdb,
  fetchTasksFromRtdb,
  fetchSettingsFromRtdb,
} from '../services/adminService';
import { ref, onValue } from 'firebase/database';
import {
  fetchUserPurchases,
  fetchUserPurchaseRequests,
  submitPlanPurchaseRequest,
  purchasePlanWithBalance,
  fetchUserDeposits,
  submitDepositRequest,
  fetchUserWithdrawals,
  submitWithdrawalRequest,
  fetchUserTaskSubmissions,
  submitTaskForReview,
  fetchUserTransactions,
  fetchUserReferralCommissions,
  fetchUserTeamMembers,
} from '../services/userService';
import { auth, rtdb, isFirebaseConfigured } from '../lib/firebase';

const EMPTY_USER: User = {
  id: '',
  name: '',
  email: '',
  phone: '',
  balance: 0,
  pendingBalance: 0,
  totalEarnings: 0,
  totalDeposits: 0,
  totalWithdrawn: 0,
  referralCode: '',
  createdAt: '',
};

interface AppContextType {
  user: User;
  isAuthenticated: boolean;
  isAdmin: boolean;
  authLoading: boolean;
  firebaseReady: boolean;
  plans: Plan[];
  purchases: UserPlanPurchase[];
  purchaseRequests: PlanPurchaseRequest[];
  tasks: TaskItem[];
  taskSubmissions: TaskSubmission[];
  deposits: DepositRequest[];
  withdrawals: WithdrawalRequest[];
  pendingWithdrawalTotal: number;
  spendableBalance: number;
  transactions: WalletTransaction[];
  referralCommissions: ReferralCommission[];
  teamMembers: TeamMemberRecord[];
  settings: AdminSettings;
  currentView: string;
  setCurrentView: (view: string) => void;
  isAdminMode: boolean;
  setIsAdminMode: (admin: boolean) => void;
  notification: { message: string; type: 'success' | 'error' | 'info' } | null;
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void;
  authError: string | null;
  setAuthError: (message: string | null) => void;

  // Auth & Profile Actions
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  activateAdminSessionIfVerified: () => Promise<boolean>;
  saveProfileChanges: (name: string, phone: string) => Promise<void>;

  // Live RTDB sync setters (used by Admin Panel after verified saves)
  setPlansExternal: (next: Plan[]) => void;
  setTasksExternal: (next: TaskItem[]) => void;
  setSettingsExternal: (next: AdminSettings) => void;

  // Real RTDB User Actions
  requestPlanPurchase: (planId: string) => Promise<PlanPurchaseRequest>;
  buyPlanNow: (planId: string) => Promise<UserPlanPurchase>;
  submitTask: (
    purchaseId: string,
    task: TaskItem,
    proofText: string,
    proofUrl?: string
  ) => Promise<TaskSubmission>;
  requestDeposit: (
    method: 'JazzCash' | 'Easypaisa',
    amount: number,
    transactionId: string,
    senderNumber: string
  ) => Promise<DepositRequest>;
  requestWithdrawal: (
    method: 'JazzCash' | 'Easypaisa',
    accountName: string,
    accountNumber: string,
    amount: number
  ) => Promise<WithdrawalRequest>;

  // Legacy wrappers preserved for compatibility
  buyPlan: (planId: string) => boolean;
  completeTask: (purchaseId: string, taskId: string) => void;
  approveDeposit: (depositId: string) => void;
  rejectDeposit: (depositId: string) => void;
  approveWithdrawal: (withdrawalId: string) => void;
  rejectWithdrawal: (withdrawalId: string) => void;
  createPlan: (plan: Omit<Plan, 'id'>) => void;
  updatePlan: (plan: Plan) => void;
  deletePlan: (planId: string) => void;
  createTask: (task: Omit<TaskItem, 'id'>) => void;
  deleteTask: (taskId: string) => void;
  updateSettings: (newSettings: AdminSettings) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User>(EMPTY_USER);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);

  const [plans, setPlans] = useState<Plan[]>(INITIAL_PLANS);
  const [purchases, setPurchases] = useState<UserPlanPurchase[]>([]);
  const [purchaseRequests, setPurchaseRequests] = useState<PlanPurchaseRequest[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [taskSubmissions, setTaskSubmissions] = useState<TaskSubmission[]>([]);
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [referralCommissions, setReferralCommissions] = useState<ReferralCommission[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberRecord[]>([]);
  const [settings, setSettings] = useState<AdminSettings>(INITIAL_SETTINGS);

  const [currentView, setCurrentView] = useState<string>('home');
  const [isAdminMode, setIsAdminModeState] = useState<boolean>(false);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const pendingWithdrawalTotal = Number(
    withdrawals
      .filter((w) => w.status === 'pending')
      .reduce((sum, w) => sum + (Number(w.amount) || 0), 0)
      .toFixed(2)
  );
  const spendableBalance = Number(
    Math.max(0, user.balance - pendingWithdrawalTotal).toFixed(2)
  );

  const showNotification = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      setNotification({ message, type });
      setTimeout(() => setNotification(null), 4500);
    },
    []
  );

  // Strictly prevent non-admin users from enabling admin mode
  const setIsAdminMode = useCallback(
    (admin: boolean) => {
      if (admin && !isAdmin) {
        setIsAdminModeState(false);
        return;
      }
      setIsAdminModeState(admin);
    },
    [isAdmin]
  );

  const hydrateAuthenticatedUser = useCallback(
    async (uid: string, fallbackEmail: string | null, fallbackName: string | null) => {
      try {
        let profilePermissionDenied = false;
        const [
          profile,
          wallet,
          adminStatus,
          remotePlans,
          remoteTasks,
          remoteSettings,
          remotePurchases,
          remotePurchaseReqs,
          remoteDeposits,
          remoteWithdrawals,
          remoteSubmissions,
          remoteTransactions,
          remoteCommissions,
        ] = await Promise.all([
          fetchUserProfile(uid).catch((err) => {
            const msg = err instanceof Error ? err.message : String(err ?? '');
            if (msg.toLowerCase().includes('permission')) {
              profilePermissionDenied = true;
            }
            return null;
          }),
          fetchWalletSummary(uid),
          checkIsAdmin(uid),
          fetchPlansFromRtdb().catch(() => []),
          fetchTasksFromRtdb().catch(() => []),
          fetchSettingsFromRtdb().catch(() => null),
          fetchUserPurchases(uid),
          fetchUserPurchaseRequests(uid),
          fetchUserDeposits(uid),
          fetchUserWithdrawals(uid),
          fetchUserTaskSubmissions(uid),
          fetchUserTransactions(uid),
          fetchUserReferralCommissions(uid),
        ]);

        if (profilePermissionDenied) {
          showNotification(
            'Realtime Database denied access to your profile. Please publish database.rules.json in Firebase Console -> Realtime Database -> Rules.',
            'error'
          );
        }

        setIsAdmin(adminStatus);
        if (!adminStatus) {
          setIsAdminModeState(false);
        }

        if (remotePlans.length > 0) {
          setPlans(remotePlans);
        }
        if (remoteTasks.length > 0) {
          setTasks(remoteTasks);
        }
        if (remoteSettings) {
          setSettings(remoteSettings);
        }

        setPurchases(remotePurchases);
        setPurchaseRequests(remotePurchaseReqs);
        setDeposits(remoteDeposits);
        setWithdrawals(remoteWithdrawals);
        setTaskSubmissions(remoteSubmissions);
        setTransactions(remoteTransactions);
        setReferralCommissions(remoteCommissions);
        if (profile?.referralCode) {
          const remoteTeam = await fetchUserTeamMembers(profile.referralCode);
          setTeamMembers(remoteTeam);
        } else {
          setTeamMembers([]);
        }

        setUser({
          id: uid,
          name: profile?.name ?? fallbackName ?? 'AI PK EARN User',
          email: profile?.email ?? fallbackEmail ?? '',
          phone: profile?.phone ?? '',
          balance: wallet.balance,
          pendingBalance: wallet.pendingBalance,
          totalEarnings: wallet.totalEarnings,
          totalDeposits: wallet.totalDeposits,
          totalWithdrawn: wallet.totalWithdrawn,
          referralCode: profile?.referralCode ?? '',
          referredBy: profile?.referredBy,
          createdAt: profile?.createdAt
            ? new Date(profile.createdAt).toISOString()
            : '',
        });
        return adminStatus;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Database access error.';
        showNotification(
          `Could not load account data: ${msg}`,
          'error'
        );
        setIsAdmin(false);
        setIsAdminModeState(false);
        setPurchases([]);
        setPurchaseRequests([]);
        setDeposits([]);
        setWithdrawals([]);
        setTaskSubmissions([]);
        setTransactions([]);
        setReferralCommissions([]);
        setTeamMembers([]);
        setUser({
          ...EMPTY_USER,
          id: uid,
          name: fallbackName ?? 'AI PK EARN User',
          email: fallbackEmail ?? '',
        });
        return false;
      }
    },
    [showNotification]
  );

  // Persistent Firebase Authentication listener
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = subscribeToAuthState(async (fbUser) => {
      if (!fbUser) {
        setIsAuthenticated(false);
        setIsAdmin(false);
        setIsAdminModeState(false);
        setUser(EMPTY_USER);
        setPurchases([]);
        setPurchaseRequests([]);
        setDeposits([]);
        setWithdrawals([]);
        setTaskSubmissions([]);
        setTransactions([]);
        setReferralCommissions([]);
        setTeamMembers([]);
        setCurrentView('home');
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      await hydrateAuthenticatedUser(fbUser.uid, fbUser.email, fbUser.displayName);
      setIsAuthenticated(true);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [hydrateAuthenticatedUser]);

  // Real-time RTDB listeners so approved deposits, rewards, and wallet balance update instantly
  useEffect(() => {
    if (!isFirebaseConfigured || !rtdb || !user.id) return;
    const uid = user.id;

    const toMs = (val: number | string | undefined): number => {
      if (typeof val === 'number') return val;
      if (typeof val === 'string') {
        const parsed = Date.parse(val);
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      return 0;
    };

    const unsubWallet = onValue(
      ref(rtdb, `wallets/${uid}`),
      (snap) => {
        if (!snap.exists()) return;
        const w = snap.val() as Partial<{
          balance: number;
          pendingBalance: number;
          totalEarnings: number;
          totalDeposits: number;
          totalWithdrawn: number;
        }>;
        setUser((prev) =>
          prev.id !== uid
            ? prev
            : {
                ...prev,
                balance: typeof w.balance === 'number' ? w.balance : 0,
                pendingBalance: typeof w.pendingBalance === 'number' ? w.pendingBalance : 0,
                totalEarnings: typeof w.totalEarnings === 'number' ? w.totalEarnings : 0,
                totalDeposits: typeof w.totalDeposits === 'number' ? w.totalDeposits : 0,
                totalWithdrawn: typeof w.totalWithdrawn === 'number' ? w.totalWithdrawn : 0,
              }
        );
      },
      () => {
        // Ignore transient permission errors before rules publish
      }
    );

    const unsubDeposits = onValue(
      ref(rtdb, `deposits/${uid}`),
      (snap) => {
        if (!snap.exists()) {
          setDeposits([]);
          return;
        }
        const raw = snap.val() as Record<string, DepositRequest>;
        const byId = new Map<string, DepositRequest>();
        for (const [key, item] of Object.entries(raw)) {
          if (!item) continue;
          const resolvedId = item.id || key;
          byId.set(resolvedId, { ...item, id: resolvedId, userId: item.userId || uid });
        }
        const list = Array.from(byId.values()).sort(
          (a, b) => toMs(b.createdAt) - toMs(a.createdAt)
        );
        setDeposits(list);
      },
      () => {
        // Ignore transient permission errors
      }
    );

    const unsubWithdrawals = onValue(
      ref(rtdb, `withdrawals/${uid}`),
      (snap) => {
        if (!snap.exists()) {
          setWithdrawals([]);
          return;
        }
        const raw = snap.val() as Record<string, WithdrawalRequest>;
        const byId = new Map<string, WithdrawalRequest>();
        for (const [key, item] of Object.entries(raw)) {
          if (!item) continue;
          const resolvedId = item.id || key;
          byId.set(resolvedId, { ...item, id: resolvedId, userId: item.userId || uid });
        }
        const list = Array.from(byId.values()).sort(
          (a, b) => toMs(b.createdAt) - toMs(a.createdAt)
        );
        setWithdrawals(list);
      },
      () => {
        // Ignore transient permission errors
      }
    );

    const unsubTx = onValue(
      ref(rtdb, `transactions/${uid}`),
      (snap) => {
        if (!snap.exists()) {
          setTransactions([]);
          return;
        }
        const raw = snap.val() as Record<string, WalletTransaction>;
        const list = Object.entries(raw)
          .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
          .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
        setTransactions(list);
      },
      () => {
        // Ignore transient permission errors
      }
    );

    const unsubCommissions = onValue(
      ref(rtdb, `referralCommissions/${uid}`),
      (snap) => {
        if (!snap.exists()) {
          setReferralCommissions([]);
          return;
        }
        const raw = snap.val() as Record<string, ReferralCommission>;
        const list = Object.entries(raw)
          .map(([id, item]) => ({ ...item, id: item.id || id, userId: item.userId || uid }))
          .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
        setReferralCommissions(list);
      },
      () => {
        // Ignore transient permission errors
      }
    );

    return () => {
      unsubWallet();
      unsubDeposits();
      unsubWithdrawals();
      unsubTx();
      unsubCommissions();
    };
  }, [user.id]);

  // Real-time RTDB listener for My Team members joining with user's referral code
  useEffect(() => {
    const refCode = (user.referralCode || '').trim().toUpperCase();
    if (!isFirebaseConfigured || !rtdb || !user.id || !refCode) return;

    const toMs = (val: number | string | undefined): number => {
      if (typeof val === 'number') return val;
      if (typeof val === 'string') {
        const parsed = Date.parse(val);
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      return 0;
    };

    const unsubTeam = onValue(
      ref(rtdb, `referrals/${refCode}`),
      (snap) => {
        if (!snap.exists()) {
          setTeamMembers([]);
          return;
        }
        const raw = snap.val() as Record<string, TeamMemberRecord>;
        const list = Object.entries(raw)
          .map(([uidKey, item]) => ({
            ...item,
            uid: item.uid || uidKey,
            referredBy: item.referredBy || refCode,
            level: 1 as const,
          }))
          .sort((a, b) => toMs(b.joinedAt) - toMs(a.joinedAt));
        setTeamMembers(list);
      },
      () => {
        // Ignore transient permission errors before rules publish
      }
    );

    return () => {
      unsubTeam();
    };
  }, [user.id, user.referralCode]);

  const activateAdminSessionIfVerified = useCallback(async (): Promise<boolean> => {
    const uid = auth?.currentUser?.uid || user.id;
    const verified = uid ? await checkIsAdmin(uid) : false;
    setIsAdmin(verified);
    if (verified) {
      setIsAdminModeState(true);
      setCurrentView('admin_dashboard');
    } else {
      setIsAdminModeState(false);
    }
    return verified;
  }, [user.id]);

  const refreshProfile = useCallback(async () => {
    if (!user.id) return;
    await hydrateAuthenticatedUser(user.id, user.email, user.name);
  }, [hydrateAuthenticatedUser, user.email, user.id, user.name]);

  const refreshUserData = refreshProfile;

  const saveProfileChanges = useCallback(
    async (name: string, phone: string) => {
      if (!user.id) {
        showNotification('Please sign in to update your profile.', 'error');
        return;
      }
      await updateUserProfile(user.id, { name, phone });
      await hydrateAuthenticatedUser(user.id, user.email, name);
      showNotification('Profile updated in Realtime Database.', 'success');
    },
    [hydrateAuthenticatedUser, showNotification, user.email, user.id]
  );

  const logout = useCallback(async () => {
    await logoutUser();
    setIsAuthenticated(false);
    setIsAdmin(false);
    setIsAdminModeState(false);
    setUser(EMPTY_USER);
    setPurchases([]);
    setPurchaseRequests([]);
    setDeposits([]);
    setWithdrawals([]);
    setTaskSubmissions([]);
    setTransactions([]);
    setReferralCommissions([]);
    setTeamMembers([]);
    setCurrentView('home');
    showNotification('Signed out successfully.', 'info');
  }, [showNotification]);

  // Real RTDB user request submissions (never mutate /wallets client-side)
  const requestPlanPurchase = useCallback(
    async (planId: string): Promise<PlanPurchaseRequest> => {
      const plan = plans.find((p) => p.id === planId);
      if (!plan) {
        throw new Error('Selected plan could not be found.');
      }
      const created = await submitPlanPurchaseRequest(plan, user.name);
      setPurchaseRequests((prev) => [created, ...prev]);
      showNotification(
        `Plan request for "${plan.name}" submitted (pending server-side wallet verification & activation).`,
        'success'
      );
      return created;
    },
    [plans, showNotification, user.name]
  );

  const buyPlanNow = useCallback(
    async (planId: string): Promise<UserPlanPurchase> => {
      const plan = plans.find((p) => p.id === planId);
      if (!plan) {
        throw new Error('Selected plan could not be found.');
      }
      if (spendableBalance < plan.price) {
        const shortfall = Number((plan.price - spendableBalance).toFixed(2));
        throw new Error(
          pendingWithdrawalTotal > 0
            ? `Insufficient available balance. PKR ${pendingWithdrawalTotal.toLocaleString()} is reserved for pending withdrawal(s). Available: PKR ${spendableBalance.toLocaleString()}. Please deposit PKR ${shortfall.toLocaleString()} more.`
            : `No Balance / Insufficient Balance. Plan "${plan.name}" requires PKR ${plan.price.toLocaleString()}, your balance is PKR ${spendableBalance.toLocaleString()}. Please deposit PKR ${shortfall.toLocaleString()} more.`
        );
      }
      const { purchase, wallet, transaction } = await purchasePlanWithBalance(plan, user.name);
      setPurchases((prev) =>
        prev.some((p) => p.id === purchase.id) ? prev : [purchase, ...prev]
      );
      setTransactions((prev) =>
        prev.some((t) => t.id === transaction.id) ? prev : [transaction, ...prev]
      );
      setUser((prev) => ({
        ...prev,
        balance: wallet.balance,
        pendingBalance: wallet.pendingBalance,
        totalEarnings: wallet.totalEarnings,
        totalDeposits: wallet.totalDeposits,
        totalWithdrawn: wallet.totalWithdrawn,
      }));
      showNotification(
        `Plan "${plan.name}" purchased and activated! PKR ${Number(plan.price).toLocaleString()} deducted from your wallet.`,
        'success'
      );
      return purchase;
    },
    [pendingWithdrawalTotal, plans, showNotification, spendableBalance, user.name]
  );

  const submitTask = useCallback(
    async (
      purchaseId: string,
      task: TaskItem,
      proofText: string,
      proofUrl?: string
    ): Promise<TaskSubmission> => {
      const created = await submitTaskForReview({
        userName: user.name,
        purchaseId,
        task,
        proofText,
        proofUrl,
      });
      setTaskSubmissions((prev) => [created, ...prev]);
      showNotification(
        `Task completed! PKR ${Number(created.reward).toLocaleString()} reward credited to your wallet immediately.`,
        'success'
      );
      return created;
    },
    [showNotification, user.name]
  );

  const requestDeposit = useCallback(
    async (
      method: 'JazzCash' | 'Easypaisa',
      amount: number,
      transactionId: string,
      senderNumber: string
    ): Promise<DepositRequest> => {
      const created = await submitDepositRequest({
        userName: user.name,
        userEmail: user.email,
        method,
        amount,
        transactionId,
        senderNumber,
        minDeposit: settings.minDeposit ?? 0,
        maxDeposit: settings.maxDeposit ?? 0,
      });
      setDeposits((prev) =>
        prev.some((d) => d.id === created.id) ? prev : [created, ...prev]
      );
      showNotification(
        `Deposit request of PKR ${amount.toLocaleString()} (TID: ${created.transactionId}) submitted for admin verification.`,
        'success'
      );
      return created;
    },
    [settings.maxDeposit, settings.minDeposit, showNotification, user.email, user.name]
  );

  const requestWithdrawal = useCallback(
    async (
      method: 'JazzCash' | 'Easypaisa',
      accountName: string,
      accountNumber: string,
      amount: number
    ): Promise<WithdrawalRequest> => {
      const created = await submitWithdrawalRequest({
        userName: user.name,
        method,
        accountName,
        accountNumber,
        amount,
        feePercent: settings.withdrawalFeePercent ?? 0,
        minWithdrawal: settings.minWithdrawal ?? 0,
        maxWithdrawal: settings.maxWithdrawal ?? 0,
        availableBalance: spendableBalance,
      });
      setWithdrawals((prev) =>
        prev.some((w) => w.id === created.id) ? prev : [created, ...prev]
      );
      showNotification(
        `Withdrawal of PKR ${amount.toLocaleString()} submitted and held from your available balance (pending admin approval).`,
        'success'
      );
      return created;
    },
    [
      settings.maxWithdrawal,
      settings.minWithdrawal,
      settings.withdrawalFeePercent,
      showNotification,
      spendableBalance,
      user.name,
    ]
  );

  // Compatibility helpers (no fake client-side mutations)
  const buyPlan = (_planId: string): boolean => {
    showNotification('Use the Request Plan action to submit a plan request.', 'info');
    return false;
  };

  const completeTask = (_purchaseId: string, _taskId: string) => {
    showNotification('Submit task proof for verification in the Tasks panel.', 'info');
  };

  const approveDeposit = (_depositId: string) => {
    showNotification('Manage deposits from the protected /admin panel.', 'info');
  };

  const rejectDeposit = (_depositId: string) => {
    showNotification('Manage deposits from the protected /admin panel.', 'info');
  };

  const approveWithdrawal = (_withdrawalId: string) => {
    showNotification('Manage withdrawals from the protected /admin panel.', 'info');
  };

  const rejectWithdrawal = (_withdrawalId: string) => {
    showNotification('Manage withdrawals from the protected /admin panel.', 'info');
  };

  const createPlan = (_planData: Omit<Plan, 'id'>) => {
    showNotification('Manage plans from the protected /admin panel.', 'info');
  };

  const updatePlan = (_updatedPlan: Plan) => {
    showNotification('Manage plans from the protected /admin panel.', 'info');
  };

  const deletePlan = (_planId: string) => {
    showNotification('Manage plans from the protected /admin panel.', 'info');
  };

  const createTask = (_taskData: Omit<TaskItem, 'id'>) => {
    showNotification('Manage tasks from the protected /admin panel.', 'info');
  };

  const deleteTask = (_taskId: string) => {
    showNotification('Manage tasks from the protected /admin panel.', 'info');
  };

  const updateSettings = (_newSettings: AdminSettings) => {
    showNotification('Manage settings from the protected /admin panel.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthenticated,
        isAdmin,
        authLoading,
        firebaseReady: isFirebaseConfigured,
        plans,
        purchases,
        purchaseRequests,
        tasks,
        taskSubmissions,
        deposits,
        withdrawals,
        pendingWithdrawalTotal,
        spendableBalance,
        transactions,
        referralCommissions,
        teamMembers,
        settings,
        currentView,
        setCurrentView,
        isAdminMode: isAdmin && isAdminMode,
        setIsAdminMode,
        notification,
        showNotification,
        authError,
        setAuthError,
        logout,
        refreshProfile,
        refreshUserData,
        activateAdminSessionIfVerified,
        saveProfileChanges,
        setPlansExternal: setPlans,
        setTasksExternal: setTasks,
        setSettingsExternal: setSettings,
        requestPlanPurchase,
        buyPlanNow,
        submitTask,
        requestDeposit,
        requestWithdrawal,
        buyPlan,
        completeTask,
        approveDeposit,
        rejectDeposit,
        approveWithdrawal,
        rejectWithdrawal,
        createPlan,
        updatePlan,
        deletePlan,
        createTask,
        deleteTask,
        updateSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
