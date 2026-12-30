import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowUpFromLine,
  Check,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  AlertCircle,
  BadgeCheck,
  Download,
} from 'lucide-react';
import { WithdrawalRequest } from '../../types';
import {
  fetchWithdrawalsForAdmin,
  reviewWithdrawalRequest,
  markWithdrawalPaid,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';
import { downloadCsv } from '../../utils/exportCsv';

export const AdminWithdrawals: React.FC = () => {
  const { showNotification } = useApp();
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'paid' | 'rejected'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<WithdrawalRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [markingPaid, setMarkingPaid] = useState<WithdrawalRequest | null>(null);
  const [payoutRef, setPayoutRef] = useState('');

  const loadWithdrawals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchWithdrawalsForAdmin();
      setWithdrawals(list);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWithdrawals();
  }, [loadWithdrawals]);

  const filtered = useMemo(
    () => (filter === 'all' ? withdrawals : withdrawals.filter((w) => w.status === filter)),
    [withdrawals, filter]
  );

  const handleDecision = async (
    wit: WithdrawalRequest,
    decision: 'approved' | 'rejected',
    reason = ''
  ) => {
    setBusyId(wit.id);
    setError(null);
    try {
      const result = await reviewWithdrawalRequest(wit, decision, reason);
      showNotification(
        decision === 'approved'
          ? result.deductedAmount > 0
            ? `Withdrawal approved! PKR ${result.deductedAmount.toLocaleString()} deducted from ${wit.userName || 'user'}'s wallet${result.newBalance !== null ? ` (new balance: PKR ${result.newBalance.toLocaleString()})` : ''}.`
            : `Withdrawal for ${wit.accountNumber} approved. Mark Paid once manual transfer completes.`
          : `Withdrawal for ${wit.accountNumber} marked rejected.`,
        decision === 'approved' ? 'success' : 'info'
      );
      setRejecting(null);
      setRejectReason('');
      await loadWithdrawals();
    } catch (err) {
      setError(getAuthErrorMessage(err));
      showNotification(getAuthErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkPaid = async () => {
    if (!markingPaid) return;
    setBusyId(markingPaid.id);
    setError(null);
    try {
      const result = await markWithdrawalPaid(markingPaid, payoutRef);
      showNotification(
        result.deductedAmount > 0
          ? `Withdrawal marked paid! PKR ${result.deductedAmount.toLocaleString()} deducted from wallet${result.newBalance !== null ? ` (new balance: PKR ${result.newBalance.toLocaleString()})` : ''}.`
          : `Withdrawal for ${markingPaid.accountNumber} marked paid and locked.`,
        'success'
      );
      setMarkingPaid(null);
      setPayoutRef('');
      await loadWithdrawals();
    } catch (err) {
      setError(getAuthErrorMessage(err));
      showNotification(getAuthErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `ai-pk-withdrawals-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        'User UID',
        'User Name',
        'Method',
        'Account Title',
        'Account Number',
        'Amount (PKR)',
        'Fee (PKR)',
        'Net Amount (PKR)',
        'Status',
        'Payout Reference',
        'Created At',
      ],
      filtered.map((w) => [
        w.id,
        w.userId,
        w.userName,
        w.method,
        w.accountName,
        w.accountNumber,
        w.amount,
        w.fee ?? 0,
        w.netAmount ?? w.amount,
        w.status,
        w.payoutReference ?? '',
        w.createdAt ? new Date(w.createdAt).toISOString() : '',
      ])
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <ArrowUpFromLine className="w-4 h-4" /> Withdrawal Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">User Payout Requests</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Process manual JazzCash &amp; Easypaisa payouts (pending &rarr; approved &rarr; paid, or rejected). Database rules block duplicate reviews.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="bg-white/10 hover:bg-white/20 text-white font-bold px-4 py-2.5 rounded-xl text-xs border border-[#D4AF37]/40 transition flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#D4AF37]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void loadWithdrawals()}
            disabled={loading}
            className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Atomic Wallet Debit Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Automatic Balance Deduction:</strong> Approving a withdrawal atomically deducts the exact PKR amount from the user&apos;s wallet balance, updates <code>totalWithdrawn</code>, and logs a debit entry in <code>/transactions</code>. Duplicate deductions are blocked automatically (including when marking paid).
        </span>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'pending', 'approved', 'paid', 'rejected'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition ${
              filter === status
                ? 'bg-[#071A33] text-[#D4AF37] shadow'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="font-black text-[#071A33] text-lg">
          Withdrawal Requests ({filtered.length})
        </h3>

        {loading ? (
          <p className="text-xs text-gray-500 py-8 text-center">Loading withdrawals...</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No {filter === 'all' ? '' : filter} withdrawal requests in Realtime Database.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">User</th>
                  <th className="p-3 font-bold">Method</th>
                  <th className="p-3 font-bold">Account Details</th>
                  <th className="p-3 font-bold">Amount</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((wit) => {
                  const isBusy = busyId === wit.id;
                  return (
                    <tr key={`${wit.userId}_${wit.id}`} className="hover:bg-gray-50/50">
                      <td className="p-3">
                        <span className="font-bold text-[#071A33] block">
                          {wit.userName || 'User'}
                        </span>
                        <span className="text-[11px] font-mono text-gray-400">
                          UID: {wit.userId}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-[#071A33]">{wit.method}</td>
                      <td className="p-3">
                        <span className="font-semibold text-gray-800 block">
                          {wit.accountName}
                        </span>
                        <span className="font-mono text-xs text-gray-500 block">
                          {wit.accountNumber}
                        </span>
                        {wit.payoutReference && (
                          <span className="font-mono text-[11px] text-emerald-700">
                            Ref: {wit.payoutReference}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className="font-black text-emerald-700 block">
                          PKR {Number(wit.amount).toLocaleString()}
                        </span>
                        {typeof wit.netAmount === 'number' && wit.netAmount !== wit.amount && (
                          <span className="text-[11px] text-gray-400">
                            Net: PKR {wit.netAmount.toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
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
                      </td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        {wit.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDecision(wit, 'approved')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejecting(wit);
                                setRejectReason('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow transition inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        ) : wit.status === 'approved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setMarkingPaid(wit);
                              setPayoutRef('');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold text-xs shadow transition inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" /> Mark Paid
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Locked</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setRejecting(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md p-6 space-y-4">
            <h3 className="font-black text-[#071A33] text-lg">Reject Withdrawal Request</h3>
            <p className="text-xs text-gray-600">
              {rejecting.method} ({rejecting.accountNumber}) — PKR{' '}
              {Number(rejecting.amount).toLocaleString()}
            </p>
            <textarea
              rows={3}
              maxLength={240}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Optional reason for rejection..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejecting(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejecting.id}
                onClick={() => void handleDecision(rejecting, 'rejected', rejectReason)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs disabled:opacity-50"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark Paid Modal */}
      {markingPaid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMarkingPaid(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md p-6 space-y-4">
            <h3 className="font-black text-[#071A33] text-lg">Confirm Manual Payout</h3>
            <p className="text-xs text-gray-600">
              {markingPaid.method} ({markingPaid.accountNumber}) — PKR{' '}
              {Number(markingPaid.netAmount ?? markingPaid.amount).toLocaleString()}
            </p>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Transfer Reference / TID (Optional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={payoutRef}
                onChange={(e) => setPayoutRef(e.target.value)}
                placeholder="e.g. JC-998877665"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMarkingPaid(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === markingPaid.id}
                onClick={() => void handleMarkPaid()}
                className="px-4 py-2 rounded-xl bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold text-xs disabled:opacity-50"
              >
                Confirm Mark Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
