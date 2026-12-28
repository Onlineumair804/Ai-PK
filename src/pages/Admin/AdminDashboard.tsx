import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  Users,
  UserCheck,
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Clock,
  Download,
} from 'lucide-react';
import {
  fetchAdminDashboardData,
  AdminDashboardData,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';
import { downloadCsv } from '../../utils/exportCsv';

export const AdminDashboard: React.FC = () => {
  const { setCurrentView, isAdmin } = useApp();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const snapshot = await fetchAdminDashboardData();
      setData(snapshot);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totalUsers = data?.users.length ?? 0;
  const activeUsers =
    data?.users.filter((u) => data.statuses[u.uid]?.status !== 'suspended').length ?? 0;

  const approvedDeposits =
    data?.deposits.filter((d) => d.status === 'approved') ?? [];
  const pendingDeposits =
    data?.deposits.filter((d) => d.status === 'pending') ?? [];
  const totalDepositAmount = approvedDeposits.reduce(
    (sum, d) => sum + (Number(d.amount) || 0),
    0
  );

  const approvedWithdrawals =
    data?.withdrawals.filter((w) => w.status === 'approved' || w.status === 'paid') ?? [];
  const paidWithdrawalsCount =
    data?.withdrawals.filter((w) => w.status === 'paid').length ?? 0;
  const pendingWithdrawals =
    data?.withdrawals.filter((w) => w.status === 'pending') ?? [];
  const totalWithdrawalAmount = approvedWithdrawals.reduce(
    (sum, w) => sum + (Number(w.amount) || 0),
    0
  );

  const activePurchasesCount =
    data?.purchases.filter((p) => p.status === 'active').length ?? 0;
  const activePlansCount =
    data?.plans.filter((p) => p.active !== false).length ?? 0;
  const completedTasksCount =
    data?.taskSubmissions.filter((s) => s.status === 'approved').length ?? 0;
  const pendingTasksCount =
    data?.taskSubmissions.filter((s) => s.status === 'pending').length ?? 0;
  const recentTransactions = data?.transactions.slice(0, 8) ?? [];

  const statCards = [
    {
      label: 'Total Registered Users',
      value: totalUsers.toLocaleString(),
      sub: `${activeUsers} active account${activeUsers === 1 ? '' : 's'}`,
      icon: Users,
      accent: 'text-[#071A33]',
      onClick: () => setCurrentView('admin_users'),
    },
    {
      label: 'Active Users',
      value: activeUsers.toLocaleString(),
      sub: `${totalUsers - activeUsers} suspended`,
      icon: UserCheck,
      accent: 'text-emerald-700',
      onClick: () => setCurrentView('admin_users'),
    },
    {
      label: 'Total Approved Deposits',
      value: `PKR ${totalDepositAmount.toLocaleString()}`,
      sub: `${approvedDeposits.length} approved record${approvedDeposits.length === 1 ? '' : 's'}`,
      icon: ArrowDownToLine,
      accent: 'text-emerald-700',
      onClick: () => setCurrentView('admin_deposits'),
    },
    {
      label: 'Pending Deposits',
      value: pendingDeposits.length.toLocaleString(),
      sub: 'Awaiting review',
      icon: Clock,
      accent: 'text-amber-600',
      onClick: () => setCurrentView('admin_deposits'),
    },
    {
      label: 'Approved / Paid Withdrawals',
      value: `PKR ${totalWithdrawalAmount.toLocaleString()}`,
      sub: `${approvedWithdrawals.length} total (${paidWithdrawalsCount} paid)`,
      icon: ArrowUpFromLine,
      accent: 'text-[#071A33]',
      onClick: () => setCurrentView('admin_withdrawals'),
    },
    {
      label: 'Pending Withdrawals',
      value: pendingWithdrawals.length.toLocaleString(),
      sub: 'Awaiting review',
      icon: Clock,
      accent: 'text-rose-600',
      onClick: () => setCurrentView('admin_withdrawals'),
    },
    {
      label: 'Active Buy Plans',
      value: activePurchasesCount.toLocaleString(),
      sub: `${activePlansCount} plan template${activePlansCount === 1 ? '' : 's'} enabled`,
      icon: Package,
      accent: 'text-[#071A33]',
      onClick: () => setCurrentView('admin_plans'),
    },
    {
      label: 'Completed Tasks',
      value: completedTasksCount.toLocaleString(),
      sub: `${pendingTasksCount} pending submission${pendingTasksCount === 1 ? '' : 's'}`,
      icon: CheckCircle2,
      accent: 'text-emerald-700',
      onClick: () => setCurrentView('admin_tasks'),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <ShieldCheck className="w-4 h-4" /> Admin Control Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">AI.PK.DESIGN Administration</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Live platform statistics loaded from Firebase Realtime Database. No placeholder financial figures are shown.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-5 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Stats</span>
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-[#D4AF37]/60 hover:shadow-md transition text-left space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  {card.label}
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#071A33]/5 text-[#D4AF37] flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className={`text-xl sm:text-2xl font-black ${card.accent}`}>
                {loading ? '—' : card.value}
              </div>
              <span className="text-xs text-gray-500 block">{card.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Pending Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-black text-[#071A33] text-base">Pending Deposits</h3>
            <button
              type="button"
              onClick={() => setCurrentView('admin_deposits')}
              className="text-xs font-bold text-[#D4AF37] hover:underline"
            >
              Review All
            </button>
          </div>
          {loading ? (
            <p className="text-xs text-gray-500 py-6 text-center">Loading deposits...</p>
          ) : pendingDeposits.length === 0 ? (
            <p className="text-xs text-gray-500 py-6 text-center">
              No pending deposit requests in Realtime Database.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingDeposits.slice(0, 4).map((dep) => (
                <div
                  key={`${dep.userId}_${dep.id}`}
                  className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-sm text-[#071A33] block truncate">
                      {dep.userName || dep.userId} ({dep.method})
                    </span>
                    <span className="text-xs text-gray-500 font-mono truncate block">
                      TID: {dep.transactionId}
                    </span>
                  </div>
                  <span className="font-black text-emerald-700 text-sm flex-shrink-0">
                    PKR {Number(dep.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-black text-[#071A33] text-base">Pending Withdrawals</h3>
            <button
              type="button"
              onClick={() => setCurrentView('admin_withdrawals')}
              className="text-xs font-bold text-[#D4AF37] hover:underline"
            >
              Review All
            </button>
          </div>
          {loading ? (
            <p className="text-xs text-gray-500 py-6 text-center">Loading withdrawals...</p>
          ) : pendingWithdrawals.length === 0 ? (
            <p className="text-xs text-gray-500 py-6 text-center">
              No pending withdrawal requests in Realtime Database.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingWithdrawals.slice(0, 4).map((wit) => (
                <div
                  key={`${wit.userId}_${wit.id}`}
                  className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-sm text-[#071A33] block truncate">
                      {wit.userName || wit.userId} ({wit.method})
                    </span>
                    <span className="text-xs text-gray-500 font-mono truncate block">
                      Acc: {wit.accountNumber}
                    </span>
                  </div>
                  <span className="font-black text-rose-600 text-sm flex-shrink-0">
                    PKR {Number(wit.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h3 className="font-black text-[#071A33] text-lg">Recent Transactions</h3>
            <span className="text-[11px] text-gray-400">
              Read-only ledger from /transactions (written only by trusted server verifier)
            </span>
          </div>
          <button
            type="button"
            disabled={!data || data.transactions.length === 0}
            onClick={() => {
              if (!data) return;
              downloadCsv(
                `ai-pk-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Transaction ID', 'User UID', 'Type', 'Direction', 'Amount (PKR)', 'Status', 'Description', 'Reference ID', 'Created At'],
                data.transactions.map((tx) => [
                  tx.id,
                  tx.userId,
                  tx.type,
                  tx.direction,
                  tx.amount,
                  tx.status,
                  tx.description,
                  tx.referenceId ?? '',
                  tx.createdAt ? new Date(tx.createdAt).toISOString() : '',
                ])
              );
            }}
            className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-4 py-2 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Transactions CSV</span>
          </button>
        </div>

        {loading ? (
          <p className="text-xs text-gray-500 py-8 text-center">Loading transaction ledger...</p>
        ) : recentTransactions.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No verified wallet transactions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">User UID</th>
                  <th className="p-3 font-bold">Type</th>
                  <th className="p-3 font-bold">Description</th>
                  <th className="p-3 font-bold">Amount</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentTransactions.map((tx) => (
                  <tr key={`${tx.userId}_${tx.id}`} className="hover:bg-gray-50/50">
                    <td className="p-3 font-mono text-xs text-gray-700">{tx.userId}</td>
                    <td className="p-3 font-semibold text-[#071A33] capitalize">
                      {tx.type.replace(/_/g, ' ')}
                    </td>
                    <td className="p-3 text-gray-600">{tx.description}</td>
                    <td
                      className={`p-3 font-black ${
                        tx.direction === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {tx.direction === 'credit' ? '+' : '-'}PKR{' '}
                      {Number(tx.amount).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-700 capitalize">
                        {tx.status}
                      </span>
                    </td>
                    <td className="p-3 text-right text-gray-500">
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
