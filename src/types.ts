export interface UserProfileRecord {
  uid: string;
  name: string;
  email: string;
  phone: string;
  referralCode: string;
  referredBy?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserAccountStatus {
  status: 'active' | 'suspended';
  reason?: string;
  updatedAt: number;
  updatedBy: string;
}

export interface WalletSummary {
  balance: number;
  pendingBalance: number;
  totalEarnings: number;
  totalDeposits: number;
  totalWithdrawn: number;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  userName?: string;
  type:
    | 'deposit'
    | 'withdrawal'
    | 'plan_purchase'
    | 'task_reward'
    | 'referral_commission'
    | 'adjustment';
  direction: 'credit' | 'debit';
  amount: number;
  description: string;
  referenceId?: string;
  status: 'completed' | 'pending' | 'rejected';
  createdAt: number | string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  balance: number;
  pendingBalance: number;
  totalEarnings: number;
  totalDeposits: number;
  totalWithdrawn: number;
  referralCode: string;
  referredBy?: string;
  createdAt: string;
  accountStatus?: 'active' | 'suspended';
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  dailyTasks: number;
  taskReward?: number;
  dailyEarning: number;
  totalProfit: number;
  description?: string;
  active?: boolean;
  badge?: string;
  features: string[];
  colorTheme: 'gold' | 'navy' | 'emerald' | 'purple';
  createdAt?: number;
  updatedAt?: number;
}

export interface UserPlanPurchase {
  id: string;
  userId: string;
  planId: string;
  planName: string;
  pricePaid: number;
  dailyTasks: number;
  dailyEarning: number;
  startDate: string | number;
  expiryDate: string | number;
  status: 'active' | 'expired' | 'completed' | 'cancelled';
  tasksCompletedToday: number;
  lastTaskDate?: string;
}

export interface PlanPurchaseRequest {
  id: string;
  userId: string;
  userName: string;
  planId: string;
  planName: string;
  price: number;
  durationDays: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number | string;
}

export interface TaskItem {
  id: string;
  planId: string; // 'all' or specific plan id
  title: string;
  description: string;
  reward: number;
  dailyLimit?: number;
  active?: boolean;
  type: 'social' | 'view' | 'ai_prompt' | 'share';
  link?: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface TaskSubmission {
  id: string;
  userId: string;
  userName?: string;
  taskId: string;
  taskTitle: string;
  planId?: string;
  purchaseId?: string;
  reward: number;
  proofText?: string;
  proofUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number | string;
  reviewedAt?: number | string;
  reviewedBy?: string;
  rejectReason?: string;
}

export interface UserTaskRecord {
  id: string;
  userId: string;
  purchaseId: string;
  taskId: string;
  taskTitle: string;
  reward: number;
  completedAt: string;
}

export interface DepositRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  method: 'JazzCash' | 'Easypaisa';
  amount: number;
  transactionId: string;
  senderNumber?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string | number;
  reviewedAt?: string | number;
  reviewedBy?: string;
  rejectReason?: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  method: 'JazzCash' | 'Easypaisa';
  accountName: string;
  accountNumber: string;
  amount: number;
  fee: number;
  netAmount: number;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  createdAt: string | number;
  reviewedAt?: string | number;
  reviewedBy?: string;
  paidAt?: string | number;
  paidBy?: string;
  payoutReference?: string;
  rejectReason?: string;
}

export interface ReferralCommission {
  id: string;
  userId: string;
  fromUserId?: string;
  fromUserName: string;
  level: 1 | 2 | 3;
  amount: number;
  source: string;
  createdAt: string | number;
}

export interface TeamMemberRecord {
  uid: string;
  name: string;
  referralCode: string;
  referredBy: string;
  phoneMasked?: string;
  joinedAt: string | number;
  level?: 1 | 2 | 3;
}

export interface AdminSettings {
  siteName?: string;
  logoUrl?: string;
  minWithdrawal: number;
  maxWithdrawal?: number;
  minDeposit?: number;
  maxDeposit?: number;
  withdrawalFeePercent: number;
  jazzCashAccount: string;
  jazzCashName: string;
  easypaisaAccount: string;
  easypaisaName: string;
  whatsappGroup: string;
  telegramChannel: string;
  supportEmail: string;
  level1Commission: number; // percentage e.g. 10%
  level2Commission: number; // e.g. 5%
  level3Commission: number; // e.g. 2%
  maintenanceMode?: boolean;
  updatedAt?: number;
  updatedBy?: string;
}

export interface AdminAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType:
    | 'user_status'
    | 'plan'
    | 'task'
    | 'task_submission'
    | 'deposit'
    | 'withdrawal'
    | 'wallet_reward'
    | 'referral_settings'
    | 'website_settings';
  targetId: string;
  details: string;
  createdAt: number;
}
