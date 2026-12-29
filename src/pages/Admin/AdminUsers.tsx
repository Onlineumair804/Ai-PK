import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Users,
  RefreshCw,
  AlertCircle,
  Search,
  Eye,
  Ban,
  CheckCircle2,
  X,
  Wallet,
  Gift,
} from 'lucide-react';
import {
  AdminUserBundle,
  fetchAdminUsers,
  fetchUserTransactionsForAdmin,
  setUserAccountStatus,
  giveAdminRewardToUser,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';
import { WalletTransaction } from '../../types';

export const AdminUsers: React.FC = () => {
  const { isAdmin, user: currentAdmin, showNotification } = useApp();
  const [bundles, setBundles] = useState<AdminUserBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [actionBusyUid, setActionBusyUid] = useState<string | null>(null);

  // Detail modal state
  const [selected, setSelected] = useState<AdminUserBundle | null>(null);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);

  // Manual reward modal state
  const [rewardTarget, setRewardTarget] = useState<AdminUserBundle | null>(null);
  const [rewardAmount, setRewardAmount] = useState('');
  const [rewardReason, setRewardReason] = useState('');
  const [rewardBusy, setRewardBusy] = useState(false);
  const [rewardError, setRewardError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) {
      setError('Administrator privileges required.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminUsers();
      setBundles(data);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bundles.filter(({ profile, status }) => {
      const effectiveStatus = status?.status ?? 'active';
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        profile.name.toLowerCase().includes(q) ||
        profile.email.toLowerCase().includes(q) ||
        profile.uid.toLowerCase().includes(q) ||
        profile.referralCode.toLowerCase().includes(q)
      );
    });
  }, [bundles, query, statusFilter]);

  const handleOpenProfile = async (bundle: AdminUserBundle) => {
    setSelected(bundle);
    setTransactions([]);
    setTxError(null);
    setTxLoading(true);
    try {
      const list = await fetchUserTransactionsForAdmin(bundle.profile.uid);
      setTransactions(list);
    } catch (err) {
      setTxError(getAuthErrorMessage(err));
    } finally {
      setTxLoading(false);
    }
  };

  const handleToggleStatus = async (bundle: AdminUserBundle) => {
    const currentStatus = bundle.status?.status ?? 'active';
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    setActionBusyUid(bundle.profile.uid);
    try {
      await setUserAccountStatus(
        bundle.profile.uid,
        nextStatus,
        nextStatus === 'suspended' ? 'Suspended by administrator' : 'Reactivated by administrator'
      );
      showNotification(
        `Account ${bundle.profile.email} set to ${nextStatus}.`,
        nextStatus === 'active' ? 'success' : 'info'
      );
      await loadUsers();
      if (selected?.profile.uid === bundle.profile.uid) {
        setSelected((prev) =>
          prev
            ? {
                ...prev,
                status: {
                  status: nextStatus,
                  updatedAt: Date.now(),
                  updatedBy: currentAdmin.id,
                },
              }
            : null
        );
      }
    } catch (err) {
      showNotification(getAuthErrorMessage(err), 'error');
    } finally {
      setActionBusyUid(null);
    }
  };

  const handleOpenReward = (bundle: AdminUserBundle) => {
    setRewardTarget(bundle);
    setRewardAmount('');
    setRewardReason('');
    setRewardError(null);
  };

  const handleGiveReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardTarget) return;
    const numericAmount = parseFloat(rewardAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setRewardError('Please enter a valid reward amount greater than 0.');
      return;
    }

    setRewardBusy(true);
    setRewardError(null);
    try {
      const updatedWallet = await giveAdminRewardToUser(
        {
          uid: rewardTarget.profile.uid,
          name: rewardTarget.profile.name,
          email: rewardTarget.profile.email,
        },
        numericAmount,
        rewardReason
      );
      showNotification(
        `Sent PKR ${numericAmount.toLocaleString()} reward to ${rewardTarget.profile.name}!`,
        'success'
      );
      if (selected?.profile.uid === rewardTarget.profile.uid) {
        setSelected((prev) => (prev ? { ...prev, wallet: updatedWallet } : null));
        try {
          const list = await fetchUserTransactionsForAdmin(rewardTarget.profile.uid);
          setTransactions(list);
        } catch {
          // Ignore refresh error
        }
      }
      setRewardTarget(null);
      setRewardAmount('');
      setRewardReason('');
      await loadUsers();
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      setRewardError(msg);
      showNotification(msg, 'error');
    } finally {
      setRewardBusy(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <Users className="w-4 h-4" /> User Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Registered Platform Users</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Search users by name, email, or UID, inspect wallet history, and activate or suspend accounts. Account status is isolated at /accountStatus and cannot be altered by users.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Users</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, UID, or referral code..."
            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'suspended')}
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="suspended">Suspended Only</option>
        </select>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="font-black text-[#071A33] text-lg">
          Showing {filtered.length} of {bundles.length} Users
        </h3>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            Loading user profiles from Realtime Database...
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No matching users found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">User</th>
                  <th className="p-3 font-bold">UID</th>
                  <th className="p-3 font-bold">Wallet Balance</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((bundle) => {
                  const { profile, status, wallet } = bundle;
                  const effectiveStatus = status?.status ?? 'active';
                  const isSelf = profile.uid === currentAdmin.id;
                  const isBusy = actionBusyUid === profile.uid;

                  return (
                    <tr key={profile.uid} className="hover:bg-gray-50/50">
                      <td className="p-3">
                        <span className="font-bold text-[#071A33] block">{profile.name}</span>
                        <span className="text-[11px] text-gray-500 block">{profile.email}</span>
                        <span className="text-[11px] text-gray-400">{profile.phone}</span>
                      </td>
                      <td className="p-3 font-mono text-[11px] text-gray-600 max-w-[140px] truncate">
                        {profile.uid}
                      </td>
                      <td className="p-3 font-black text-[#071A33]">
                        PKR {wallet.balance.toLocaleString()}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            effectiveStatus === 'suspended'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {effectiveStatus === 'suspended' ? (
                            <Ban className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          <span className="capitalize">{effectiveStatus}</span>
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenReward(bundle)}
                          className="px-3 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold text-xs shadow transition inline-flex items-center gap-1"
                        >
                          <Gift className="w-3.5 h-3.5" /> Reward
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleOpenProfile(bundle)}
                          className="px-3 py-1.5 rounded-lg bg-[#071A33]/10 hover:bg-[#071A33]/20 text-[#071A33] font-bold text-xs transition inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || (isSelf && effectiveStatus === 'active')}
                          onClick={() => void handleToggleStatus(bundle)}
                          className={`px-3 py-1.5 rounded-lg font-bold text-xs transition inline-flex items-center gap-1 disabled:opacity-40 ${
                            effectiveStatus === 'suspended'
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-rose-600 hover:bg-rose-700 text-white'
                          }`}
                        >
                          {effectiveStatus === 'suspended' ? 'Activate' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Profile & Wallet Transaction History Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSelected(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-xl font-black text-[#071A33]">{selected.profile.name}</h3>
                <p className="text-xs text-gray-500">{selected.profile.email}</p>
                <p className="text-[11px] font-mono text-gray-400 mt-1">
                  UID: {selected.profile.uid}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenReward(selected)}
                  className="px-3 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold text-xs shadow transition inline-flex items-center gap-1.5"
                >
                  <Gift className="w-3.5 h-3.5" /> Give Reward
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-gray-50 p-3 rounded-2xl">
                <span className="text-gray-500 block">Balance</span>
                <span className="font-black text-[#071A33] text-sm">
                  PKR {selected.wallet.balance.toLocaleString()}
                </span>
              </div>
              <div className="bg-gray-50 p-3 rounded-2xl">
                <span className="text-gray-500 block">Earnings</span>
                <span className="font-black text-emerald-700 text-sm">
                  PKR {selected.wallet.totalEarnings.toLocaleString()}
                </span>
              </div>
              <div className="bg-gray-50 p-3 rounded-2xl">
                <span className="text-gray-500 block">Deposits</span>
                <span className="font-black text-[#071A33] text-sm">
                  PKR {selected.wallet.totalDeposits.toLocaleString()}
                </span>
              </div>
              <div className="bg-gray-50 p-3 rounded-2xl">
                <span className="text-gray-500 block">Withdrawn</span>
                <span className="font-black text-[#071A33] text-sm">
                  PKR {selected.wallet.totalWithdrawn.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#071A33]/5 p-4 rounded-2xl">
              <div>
                <span className="text-gray-500 block">Phone</span>
                <span className="font-bold text-[#071A33]">{selected.profile.phone}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Referral Code</span>
                <span className="font-mono font-bold text-[#071A33]">
                  {selected.profile.referralCode}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Referred By</span>
                <span className="font-mono font-bold text-[#071A33]">
                  {selected.profile.referredBy || 'None'}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Joined</span>
                <span className="font-bold text-[#071A33]">
                  {selected.profile.createdAt
                    ? new Date(selected.profile.createdAt).toLocaleString()
                    : '—'}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-black text-[#071A33] text-sm flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#D4AF37]" /> Wallet Transaction History
              </h4>
              {txError && (
                <p className="text-xs text-rose-600">{txError}</p>
              )}
              {txLoading ? (
                <p className="text-xs text-gray-500 py-4 text-center">Loading transactions...</p>
              ) : transactions.length === 0 ? (
                <p className="text-xs text-gray-500 py-4 text-center">
                  No verified wallet transactions recorded for this user yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#071A33] block capitalize">
                          {tx.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-gray-500">{tx.description}</span>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span
                          className={`font-black block ${
                            tx.direction === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {tx.direction === 'credit' ? '+' : '-'}PKR{' '}
                          {Number(tx.amount).toLocaleString()}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : '—'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Give Custom Reward / Bonus Modal */}
      {rewardTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => !rewardBusy && setRewardTarget(null)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleGiveReward}
            className="relative z-10 bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-black text-[#071A33] text-lg flex items-center gap-2">
                  <Gift className="w-5 h-5 text-[#D4AF37]" /> Give Custom Reward
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Send bonus/reward directly to{' '}
                  <strong className="text-[#071A33]">{rewardTarget.profile.name}</strong> (
                  {rewardTarget.profile.email})
                </p>
              </div>
              <button
                type="button"
                disabled={rewardBusy}
                onClick={() => setRewardTarget(null)}
                className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600"
                aria-label="Close reward modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#071A33]/5 p-3 rounded-xl text-xs flex justify-between items-center">
              <span className="text-gray-600">Current Wallet Balance</span>
              <span className="font-black text-[#071A33]">
                PKR {rewardTarget.wallet.balance.toLocaleString()}
              </span>
            </div>

            {rewardError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{rewardError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Reward Amount (PKR)
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                max="10000000"
                required
                value={rewardAmount}
                onChange={(e) => setRewardAmount(e.target.value)}
                placeholder="e.g. 250"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Reason / Note (Shown to User)
              </label>
              <input
                type="text"
                maxLength={240}
                value={rewardReason}
                onChange={(e) => setRewardReason(e.target.value)}
                placeholder="e.g. Bonus reward / Special gift"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={rewardBusy}
                onClick={() => setRewardTarget(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={rewardBusy}
                className="px-5 py-2 rounded-xl bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold text-xs shadow flex items-center gap-1.5 disabled:opacity-50"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>{rewardBusy ? 'Sending...' : 'Send Reward Now'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
