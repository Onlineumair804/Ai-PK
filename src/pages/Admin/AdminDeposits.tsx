import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowDownToLine,
  Check,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  AlertCircle,
  Download,
} from 'lucide-react';
import { DepositRequest } from '../../types';
import {
  fetchDepositsForAdmin,
  reviewDepositRequest,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';
import { downloadCsv } from '../../utils/exportCsv';

export const AdminDeposits: React.FC = () => {
  const { showNotification } = useApp();
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<DepositRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadDeposits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchDepositsForAdmin();
      setDeposits(list);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDeposits();
  }, [loadDeposits]);

  const filtered = useMemo(
    () => (filter === 'all' ? deposits : deposits.filter((d) => d.status === filter)),
    [deposits, filter]
  );

  const handleDecision = async (
    dep: DepositRequest,
    decision: 'approved' | 'rejected',
    reason = ''
  ) => {
    setBusyId(dep.id);
    setError(null);
    try {
      const result = await reviewDepositRequest(dep, decision, reason);
      const refSuffix =
        decision === 'approved' && result.commissionsPaidCount > 0
          ? ` + ${result.commissionsPaidCount} referral commission(s) (PKR ${result.commissionsTotal.toLocaleString()}) credited.`
          : '';
      const warningSuffix =
        result.warnings && result.warnings.length > 0
          ? ` (${result.warnings.join(' ')})`
          : '';
      showNotification(
        decision === 'approved'
          ? `Deposit TID ${dep.transactionId} approved! PKR ${Number(dep.amount).toLocaleString()} credited to ${dep.userName || 'user'}'s wallet.${refSuffix}${warningSuffix}`
          : `Deposit TID ${dep.transactionId} rejected.`,
        decision === 'approved' ? (warningSuffix ? 'info' : 'success') : 'info'
      );
      if (warningSuffix) {
        setError(result.warnings.join(' '));
      }
      setRejecting(null);
      setRejectReason('');
      await loadDeposits();
    } catch (err) {
      setError(getAuthErrorMessage(err));
      showNotification(getAuthErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `ai-pk-deposits-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        'User UID',
        'User Name',
        'Email',
        'Method',
        'Sender Number',
        'Transaction ID',
        'Amount (PKR)',
        'Status',
        'Reject Reason',
        'Created At',
      ],
      filtered.map((d) => [
        d.id,
        d.userId,
        d.userName,
        d.userEmail ?? '',
        d.method,
        d.senderNumber,
        d.transactionId,
        d.amount,
        d.status,
        d.rejectReason ?? '',
        d.createdAt ? new Date(d.createdAt).toISOString() : '',
      ])
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <ArrowDownToLine className="w-4 h-4" /> Deposit Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">User Deposit Verification</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Verify Transaction IDs (TID) before approval. Duplicate TID approvals are blocked atomically at /usedTransactionIds.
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
            onClick={() => void loadDeposits()}
            disabled={loading}
            className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Atomic Approval & Auto-Credit Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Instant Wallet Credit on Approval:</strong> Approving a deposit atomically locks its Transaction ID against duplicates, marks it <code>approved</code>, credits the exact PKR amount to the user&apos;s wallet, and records a ledger transaction visible to the user immediately.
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
        {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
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
          Deposit Requests ({filtered.length})
        </h3>

        {loading ? (
          <p className="text-xs text-gray-500 py-8 text-center">Loading deposits...</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No {filter === 'all' ? '' : filter} deposit requests in Realtime Database.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">User</th>
                  <th className="p-3 font-bold">Method</th>
                  <th className="p-3 font-bold">Transaction ID</th>
                  <th className="p-3 font-bold">Amount</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((dep) => {
                  const isBusy = busyId === dep.id;
                  return (
                    <tr key={`${dep.userId}_${dep.id}`} className="hover:bg-gray-50/50">
                      <td className="p-3">
                        <span className="font-bold text-[#071A33] block">
                          {dep.userName || 'User'}
                        </span>
                        <span className="text-[11px] font-mono text-gray-400 block">
                          UID: {dep.userId}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-[#071A33]">{dep.method}</td>
                      <td className="p-3 font-mono font-bold text-gray-700">
                        {dep.transactionId}
                      </td>
                      <td className="p-3 font-black text-[#071A33]">
                        PKR {Number(dep.amount).toLocaleString()}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            dep.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : dep.status === 'rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {dep.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                          {dep.status === 'pending' && <Clock className="w-3 h-3" />}
                          {dep.status === 'rejected' && <XCircle className="w-3 h-3" />}
                          <span className="capitalize">{dep.status}</span>
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        {dep.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDecision(dep, 'approved')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejecting(dep);
                                setRejectReason('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow transition inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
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
            <h3 className="font-black text-[#071A33] text-lg">Reject Deposit Request</h3>
            <p className="text-xs text-gray-600">
              TID <strong className="font-mono">{rejecting.transactionId}</strong> — PKR{' '}
              {Number(rejecting.amount).toLocaleString()}
            </p>
            <textarea
              rows={3}
              maxLength={240}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Optional reason for rejection (e.g. TID not found)..."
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
    </div>
  );
};
