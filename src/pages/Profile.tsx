import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  LogOut,
  ShieldCheck,
  Mail,
  Phone,
  Edit2,
  Save,
  X,
} from 'lucide-react';
import { getAuthErrorMessage } from '../services/authService';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const Profile: React.FC = () => {
  const {
    user,
    spendableBalance,
    pendingWithdrawalTotal,
    transactions,
    referralCommissions,
    setCurrentView,
    logout,
    saveProfileChanges,
    showNotification,
  } = useApp();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEditName(user.name);
    setEditPhone(user.phone);
  }, [user.name, user.phone]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      showNotification(getAuthErrorMessage(err), 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfileChanges(editName, editPhone);
      setIsEditing(false);
    } catch (err) {
      showNotification(getAuthErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Profile Card */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row items-center gap-6">
        <div className="w-20 h-20 rounded-2xl bg-[#D4AF37] text-[#071A33] font-black text-3xl flex items-center justify-center shadow-lg ring-4 ring-[#D4AF37]/40 flex-shrink-0">
          {(user.name || 'A').charAt(0).toUpperCase()}
        </div>
        <div className="text-center sm:text-left space-y-2 flex-1">
          <div className="inline-flex items-center gap-1.5 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40">
            <ShieldCheck className="w-3.5 h-3.5" /> Authenticated Account
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">{user.name || 'AI PK EARN Member'}</h1>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-gray-300">
            <span className="flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-[#D4AF37]" /> {user.email}
            </span>
            {user.phone && (
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#D4AF37]" /> {user.phone}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className="bg-white/10 hover:bg-white/20 text-[#D4AF37] font-bold px-4 py-2.5 rounded-xl text-xs transition border border-[#D4AF37]/40 flex items-center gap-2"
          >
            {isEditing ? <X className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
            <span>{isEditing ? 'Cancel' : 'Edit Profile'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="bg-white/10 hover:bg-rose-900/40 text-rose-300 font-bold px-4 py-2.5 rounded-xl text-xs transition border border-rose-500/30 flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Inline Profile Editor (safe fields only: name & phone) */}
      {isEditing && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700">Phone Number</label>
            <input
              type="tel"
              required
              minLength={7}
              maxLength={20}
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-6 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Financial Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Available Balance</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">
            PKR {spendableBalance.toLocaleString()}
          </div>
          {pendingWithdrawalTotal > 0 && (
            <span className="block text-[11px] text-amber-600 font-semibold mt-0.5">
              Pending Withdraw: -PKR {pendingWithdrawalTotal.toLocaleString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCurrentView('deposit')}
            className="mt-2 text-xs text-[#D4AF37] font-bold hover:underline"
          >
            + Deposit Funds
          </button>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Pending Balance</span>
          <div className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
            PKR {user.pendingBalance.toLocaleString()}
          </div>
          <span className="mt-2 block text-xs text-gray-400">Awaiting verification</span>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Total Deposits</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">
            PKR {user.totalDeposits.toLocaleString()}
          </div>
          <span className="mt-2 block text-xs text-gray-400">Verified ledger</span>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Total Withdrawn</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">
            PKR {user.totalWithdrawn.toLocaleString()}
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('withdraw')}
            className="mt-2 text-xs text-emerald-600 font-bold hover:underline"
          >
            Request Withdrawal
          </button>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Referral Rewards</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">
            {referralCommissions.length}
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('invite')}
            className="mt-2 text-xs text-[#D4AF37] font-bold hover:underline"
          >
            View Network
          </button>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setCurrentView('deposit')}
          className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] p-5 rounded-2xl shadow font-bold flex items-center justify-between transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <ArrowDownCircle className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div className="text-left">
              <span className="block text-sm">Deposit Funds via JazzCash / Easypaisa</span>
              <span className="text-xs text-gray-300 font-normal">
                Submit deposit requests for verification
              </span>
            </div>
          </div>
          <span>&rarr;</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentView('withdraw')}
          className="bg-emerald-700 hover:bg-emerald-800 text-white p-5 rounded-2xl shadow font-bold flex items-center justify-between transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <ArrowUpCircle className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <span className="block text-sm">Withdraw Earnings</span>
              <span className="text-xs text-emerald-200 font-normal">
                Manual payout via JazzCash / Easypaisa
              </span>
            </div>
          </div>
          <span>&rarr;</span>
        </button>
      </div>

      {/* Install Android App Card */}
      <PWAInstallButton variant="card" />

      {/* Wallet Transaction History */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <h3 className="font-black text-[#071A33] text-lg">
            Wallet Transaction History ({transactions.length})
          </h3>
          <span className="text-[11px] text-gray-400">
            Immutable read-only ledger from /transactions
          </span>
        </div>

        {transactions.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No verified wallet transactions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">Transaction ID</th>
                  <th className="p-3 font-bold">Type</th>
                  <th className="p-3 font-bold">Description</th>
                  <th className="p-3 font-bold">Amount</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50/50">
                    <td className="p-3 font-mono text-xs text-gray-500">{tx.id}</td>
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
