import { Plan, TaskItem, AdminSettings } from './types';

// Catalog preview templates only — no fake user accounts, balances, or transactions.
export const INITIAL_PLANS: Plan[] = [
  {
    id: 'plan_1',
    name: 'AI Starter Plan',
    price: 1500,
    durationDays: 30,
    dailyTasks: 3,
    taskReward: 40,
    dailyEarning: 120,
    totalProfit: 3600,
    description: 'Entry-level platform access with 3 daily verified micro-tasks.',
    active: true,
    badge: 'Popular',
    features: ['3 AI Micro-Tasks / day', 'Basic WhatsApp Support', 'Instant Task Verification', 'Level 1 Referral Bonus'],
    colorTheme: 'navy'
  },
  {
    id: 'plan_2',
    name: 'AI Professional Plan',
    price: 3500,
    durationDays: 45,
    dailyTasks: 5,
    taskReward: 62,
    dailyEarning: 310,
    totalProfit: 13950,
    description: 'Balanced digital service access with priority task queues.',
    active: true,
    badge: 'Best Value',
    features: ['5 AI Verification Tasks / day', 'Priority Support', 'Daily Instant Payouts', 'Level 1 & 2 Referrals'],
    colorTheme: 'gold'
  },
  {
    id: 'plan_3',
    name: 'AI Elite Executive',
    price: 7500,
    durationDays: 60,
    dailyTasks: 8,
    taskReward: 93.75,
    dailyEarning: 750,
    totalProfit: 45000,
    description: 'Expanded tier with 8 daily tasks and 3-level referral eligibility.',
    active: true,
    badge: 'High Yield',
    features: ['8 Premium AI Tasks / day', 'VIP 24/7 Support Channel', 'Zero Withdrawal Fees', '3-Level Referral Commission'],
    colorTheme: 'emerald'
  },
  {
    id: 'plan_4',
    name: 'AI Enterprise VIP',
    price: 15000,
    durationDays: 90,
    dailyTasks: 12,
    taskReward: 150,
    dailyEarning: 1800,
    totalProfit: 162000,
    description: 'Full-access tier with dedicated support and 12 daily tasks.',
    active: true,
    badge: 'Max Earnings',
    features: ['12 Unlimited AI & Design Tasks', 'Dedicated Account Manager', 'Instant VIP Withdrawals', 'Max Referral Multiplier'],
    colorTheme: 'gold'
  }
];

export const INITIAL_TASKS: TaskItem[] = [
  {
    id: 'task_1',
    planId: 'plan_1',
    title: 'Verify AI Image Generation Prompt',
    description: 'Review and validate synthetic text-to-image prompt consistency for AI PK EARN repository.',
    reward: 40,
    dailyLimit: 1,
    active: true,
    type: 'ai_prompt',
    link: 'https://ai.pk.design/tasks/verify/1'
  },
  {
    id: 'task_2',
    planId: 'plan_1',
    title: 'Social Media Engagement Check',
    description: 'Verify official community broadcast post interaction on verified channels.',
    reward: 40,
    dailyLimit: 1,
    active: true,
    type: 'social',
    link: 'https://ai.pk.design/tasks/social/1'
  },
  {
    id: 'task_3',
    planId: 'plan_1',
    title: 'Data Classification Test',
    description: 'Categorize metadata tags for digital asset cataloging.',
    reward: 40,
    dailyLimit: 1,
    active: true,
    type: 'view',
    link: 'https://ai.pk.design/tasks/data/1'
  },
  {
    id: 'task_4',
    planId: 'plan_2',
    title: 'Advanced LLM Output Accuracy Rating',
    description: 'Rate generated code snippet syntax for Urdu/English localization corpus.',
    reward: 62,
    dailyLimit: 1,
    active: true,
    type: 'ai_prompt',
    link: 'https://ai.pk.design/tasks/verify/2'
  },
  {
    id: 'task_5',
    planId: 'plan_2',
    title: 'Digital Artwork Quality Audit',
    description: 'Inspect resolution metrics and watermarking on partner graphic assets.',
    reward: 62,
    dailyLimit: 1,
    active: true,
    type: 'view',
    link: 'https://ai.pk.design/tasks/audit/1'
  },
  {
    id: 'task_6',
    planId: 'plan_3',
    title: 'Enterprise AI Model Benchmark Validation',
    description: 'Run automated latency benchmark check and verify response fidelity.',
    reward: 93.75,
    dailyLimit: 1,
    active: true,
    type: 'ai_prompt',
    link: 'https://ai.pk.design/tasks/benchmark/1'
  }
];

export const INITIAL_SETTINGS: AdminSettings = {
  siteName: 'AI PK EARN',
  logoUrl: '',
  minWithdrawal: 500,
  maxWithdrawal: 50000,
  minDeposit: 500,
  maxDeposit: 100000,
  withdrawalFeePercent: 0,
  jazzCashAccount: '',
  jazzCashName: '',
  easypaisaAccount: '',
  easypaisaName: '',
  whatsappGroup: 'https://chat.whatsapp.com/ai-pk-design-official',
  telegramChannel: 'https://t.me/aipkdesign_official',
  supportEmail: 'support@ai.pk.design',
  level1Commission: 10,
  level2Commission: 5,
  level3Commission: 2,
  maintenanceMode: false
};
