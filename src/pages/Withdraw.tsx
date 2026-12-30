import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  BadgeCheck,
  LogOut,
} from 'lucide-react';
import { getAuthErrorMessage } from '../services/authService';

export const Withdraw: React.FC = () => {
  const {
    user,
    settings,
    withdrawals,
    pendingWithdrawalTotal,
    spendableBalance,
    requestWithdrawal,
    showNotification,
    logout,
  } = useApp();
  const [method, setMethod] = useState<'JazzCash' | 'Easypaisa'>('JazzCash');
  const [accountName, setAccountName] = useState<string>(user.name);
  const [accountNumber, setAccountNumber] = useState<string>(user.phone);
  const [amount, setAmount] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const prefilledRef = useRef({ name: Boolean(user.name), phone: Boolean(user.phone) });

  useEffect(() => {
    if (!prefilledRef.current.name && user.name) {
      setAccountName(user.name);
      prefilledRef.current.name = true;
    }
    if (!prefilledRef.current.phone && user.phone) {
      setAccountNumber(user.phone);
      prefilledRef.current.phone = true;
    }
  }, [user.name, user.phone]);

  const minWithdrawal = settings.minWithdrawal ?? 0;
  const maxWithdrawal = settings.maxWithdrawal ?? 0;
  const feePercent = settings.withdrawalFeePercent ?? 0;
  const numericAmount = parseFloat(amount) || 0;
  const feeAmount = Number(((numericAmount * Math.max(0, feePercent)) / 100).toFixed(2));
  const netPayout = Number(Math.max(0, numericAmount - feeAmount).toFixed(2));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setError(null);
    setSubmitting(true);
    try {
      await requestWithdrawal(
        method,
        accountName.trim(),
        accountNumber.trim(),
        parseFloat(amount)
      );
      setAmount('');
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      setError(msg);
      showNotification(msg, 'error');
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <ArrowUpCircle className="w-4 h-4" /> Earnings Payout
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            Withdraw Funds to JazzCash or Easypaisa
          </h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Limits: <strong className="text-[#D4AF37]">PKR {minWithdrawal.toLocaleString()}</strong>
            {maxWithdrawal > 0 ? ` – PKR ${maxWithdrawal.toLocaleString()}` : '+'}
            {feePercent > 0 ? ` • Fee: ${feePercent}%` : ''}
          </p>
        </div>
        <div className="bg-white/10 px-4 py-3 rounded-2xl border border-[#D4AF37]/40 text-right">
          <span className="block text-xs text-gray-300">Available Balance</span>
          <span className="text-lg font-black text-[#D4AF37]">
            PKR {spendableBalance.toLocaleString()}
          </span>
          {pendingWithdrawalTotal > 0 && (
            <>
              <span className="block text-[11px] text-amber-300">
                Pending Withdraw: -PKR {pendingWithdrawalTotal.toLocaleString()}
              </span>
              <span className="block text-[10px] text-gray-300">
                Wallet Total: PKR {user.balance.toLocaleString()}
              </span>
            </>
          )}
          {user.pendingBalance > 0 && (
            <span className="block text-[11px] text-amber-300">
              Pending: PKR {user.pendingBalance.toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
          {/session|sign in/i.test(error) && (
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex-shrink-0 self-start sm:self-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign In Again</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Withdrawal Form */}
        <div className="lg:col-span-1 bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <h3 className="font-black text-[#071A33] text-lg">Request Payout</h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Payment Method Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Select Payout Method</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMethod('JazzCash')}
                  className={`py-2.5 px-4 rounded-xl text-xs font-bold border transition ${
                    method === 'JazzCash'
                      ? 'bg-[#071A33] text-[#D4AF37] border-[#071A33] shadow'
                      : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  JazzCash
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('Easypaisa')}
                  className={`py-2.5 px-4 rounded-xl text-xs font-bold border transition ${
                    method === 'Easypaisa'
                      ? 'bg-[#071A33] text-[#D4AF37] border-[#071A33] shadow'
                      : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  Easypaisa
                </button>
              </div>
            </div>

            {/* Account Holder Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Account Holder Name</label>
              <input
                type="text"
                minLength={2}
                maxLength={100}
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] font-bold focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            {/* Account / Mobile Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Account / Mobile Number
              </label>
              <input
                type="text"
                minLength={7}
                maxLength={25}
                placeholder="e.g. 03001234567"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            {/* Withdrawal Amount */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Withdrawal Amount (PKR)</label>
              <input
                type="number"
                min={minWithdrawal || 1}
                max={maxWithdrawal > 0 ? maxWithdrawal : undefined}
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
              <span className="text-[11px] text-gray-400">
                Min: PKR {minWithdrawal.toLocaleString()}
                {maxWithdrawal > 0 ? ` • Max: PKR ${maxWithdrawal.toLocaleString()}` : ''}
              </span>
            </div>

            {numericAmount > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 text-xs space-y-1">
                <div className="flex justify-between text-gray-600">
                  <span>Fee ({feePercent}%):</span>
                  <span className="font-semibold">PKR {feeAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[#071A33] font-black border-t border-gray-200 pt-1">
                  <span>Estimated Net Payout:</span>
                  <span>PKR {netPayout.toLocaleString()}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 rounded-xl text-sm shadow transition disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Request Withdrawal Payout'}
            </button>
          </form>
        </div>

        {/* Withdrawal History */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-black text-[#071A33] text-lg">
            Withdrawal History &amp; Status ({withdrawals.length})
          </h3>

          {withdrawals.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              No withdrawal requests submitted yet.
            </p>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden space-y-3">
                {withdrawals.map((wit) => (
                  <div
                    key={wit.id}
                    className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-black text-[#071A33] text-sm block">
                          {wit.method}
                        </span>
                        <span className="text-xs text-gray-600 font-mono block">
                          {wit.accountNumber}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${
                          wit.status === 'paid'
                            ? 'bg-[#071A33] text-[#D4AF37]'
                            : wit.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : wit.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {wit.status === 'paid' && <BadgeCheck className="w-3 h-3" />}
                        {wit.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                        {wit.status === 'pending' && <Clock className="w-3 h-3" />}
                        {wit.status === 'rejected' && <XCircle className="w-3 h-3" />}
                        <span className="capitalize">{wit.status}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-200/70">
                      <div>
                        <span className="font-black text-emerald-700 text-sm block">
                          PKR {Number(wit.amount).toLocaleString()}
                        </span>
                        {typeof wit.netAmount === 'number' && wit.netAmount !== wit.amount && (
                          <span className="text-[11px] text-gray-500">
                            Net: PKR {wit.netAmount.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-gray-500">
                        {wit.createdAt ? new Date(wit.createdAt).toLocaleDateString() : '—'}
                      </span>
                    </div>

                    {wit.payoutReference && (
                      <span className="block text-[11px] text-emerald-700 font-mono">
                        Ref: {wit.payoutReference}
                      </span>
                    )}
                    {wit.rejectReason && (
                      <span className="block text-[11px] text-rose-600">
                        Reason: {wit.rejectReason}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                      <th className="p-3 font-bold">Method</th>
                      <th className="p-3 font-bold">Account</th>
                      <th className="p-3 font-bold">Amount</th>
                      <th className="p-3 font-bold">Date</th>
                      <th className="p-3 font-bold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {withdrawals.map((wit) => (
                      <tr key={wit.id} className="hover:bg-gray-50/50">
                        <td className="p-3 font-bold text-[#071A33]">{wit.method}</td>
                        <td className="p-3 text-gray-600 font-mono text-xs">
                          {wit.accountNumber}
                          {wit.payoutReference && (
                            <span className="block text-[11px] text-emerald-700">
                              Ref: {wit.payoutReference}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <span className="font-black text-emerald-600 block">
                            PKR {Number(wit.amount).toLocaleString()}
                          </span>
                          {typeof wit.netAmount === 'number' && wit.netAmount !== wit.amount && (
                            <span className="text-[11px] text-gray-400">
                              Net: PKR {wit.netAmount.toLocaleString()}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-gray-500">
                          {wit.createdAt ? new Date(wit.createdAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="p-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                              wit.status === 'paid'
                                ? 'bg-[#071A33] text-[#D4AF37]'
                                : wit.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : wit.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {wit.status === 'paid' && <BadgeCheck className="w-3 h-3" />}
                            {wit.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                            {wit.status === 'pending' && <Clock className="w-3 h-3" />}
                            {wit.status === 'rejected' && <XCircle className="w-3 h-3" />}
                            <span className="capitalize">{wit.status}</span>
                          </span>
                          {wit.rejectReason && (
                            <span className="block text-[11px] text-rose-600 mt-1">
                              {wit.rejectReason}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
