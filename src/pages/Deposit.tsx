import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowDownCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import { getAuthErrorMessage } from '../services/authService';

export const Deposit: React.FC = () => {
  const { user, settings, deposits, requestDeposit, showNotification } = useApp();
  const [method, setMethod] = useState<'JazzCash' | 'Easypaisa'>('JazzCash');
  const [amount, setAmount] = useState<string>('');
  const [transactionId, setTransactionId] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState<string>('');
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const minDeposit = settings.minDeposit ?? 0;
  const maxDeposit = settings.maxDeposit ?? 0;
  const activeAccNumber =
    method === 'JazzCash' ? settings.jazzCashAccount : settings.easypaisaAccount;
  const activeAccName =
    method === 'JazzCash' ? settings.jazzCashName : settings.easypaisaName;

  const handleCopyAcc = () => {
    if (!activeAccNumber) return;
    navigator.clipboard.writeText(activeAccNumber);
    setCopiedAcc(true);
    setTimeout(() => setCopiedAcc(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    setError(null);
    setSubmitting(true);
    try {
      await requestDeposit(method, numAmount, transactionId.trim(), senderNumber.trim());
      setAmount('');
      setTransactionId('');
      setSenderNumber('');
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      setError(msg);
      showNotification(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <ArrowDownCircle className="w-4 h-4" /> Secure Wallet Deposit
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            Deposit Funds via JazzCash &amp; Easypaisa
          </h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Submit your transfer details and Transaction ID (TID) for verification. Duplicate TIDs are blocked upon approval.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="bg-white/10 px-4 py-3 rounded-2xl border border-[#D4AF37]/40 text-right text-xs">
            <span className="block text-gray-300">Available Wallet Balance</span>
            <span className="font-black text-[#D4AF37] text-sm">
              PKR {user.balance.toLocaleString()}
            </span>
            <span className="block text-[11px] text-emerald-300 mt-0.5">
              Approved Deposits: PKR {user.totalDeposits.toLocaleString()}
            </span>
          </div>
          <div className="bg-white/10 px-4 py-3 rounded-2xl border border-white/20 text-right text-xs">
            <span className="block text-gray-300">Deposit Limits</span>
            <span className="font-black text-white text-sm">
              PKR {minDeposit.toLocaleString()}
              {maxDeposit > 0 ? ` – ${maxDeposit.toLocaleString()}` : '+'}
            </span>
          </div>
        </div>
      </div>

      {/* Verification & Auto-Credit Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Automatic Wallet Credit:</strong> Your deposit request starts as <code>pending</code>. Once the administrator verifies and approves your Transaction ID (TID), the approved amount is credited to your wallet balance automatically in real time.
        </span>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Deposit Form */}
        <div className="lg:col-span-1 bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <h3 className="font-black text-[#071A33] text-lg">New Deposit Request</h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Payment Method Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Select Payment Method</label>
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

            {/* Merchant Account Details Box */}
            <div className="bg-[#071A33]/5 p-4 rounded-2xl border border-[#D4AF37]/30 space-y-2 text-xs">
              <div className="flex justify-between items-center text-gray-600">
                <span>Account Title:</span>
                <span className="font-bold text-[#071A33]">
                  {activeAccName || 'Not configured'}
                </span>
              </div>
              <div className="flex justify-between items-center text-gray-600">
                <span>Account Number:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-[#071A33]">
                    {activeAccNumber || 'Not configured'}
                  </span>
                  {activeAccNumber && (
                    <button
                      type="button"
                      onClick={handleCopyAcc}
                      className="text-[#D4AF37] hover:underline"
                      title="Copy Account Number"
                    >
                      {copiedAcc ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Amount Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Deposit Amount (PKR)</label>
              <input
                type="number"
                min={minDeposit || 1}
                max={maxDeposit > 0 ? maxDeposit : undefined}
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
              <span className="text-[11px] text-gray-400">
                Min: PKR {minDeposit.toLocaleString()}
                {maxDeposit > 0 ? ` • Max: PKR ${maxDeposit.toLocaleString()}` : ''}
              </span>
            </div>

            {/* Sender Phone Number */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Your Sender Mobile Number
              </label>
              <input
                type="text"
                minLength={7}
                maxLength={25}
                placeholder="e.g. 03001234567"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            {/* Transaction ID */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Transaction ID / TID</label>
              <input
                type="text"
                minLength={4}
                maxLength={64}
                placeholder="e.g. TR123456789"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] font-mono focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold py-3 rounded-xl text-sm shadow transition disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Deposit Request'}
            </button>
          </form>
        </div>

        {/* Deposit History */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-black text-[#071A33] text-lg">
            Deposit History &amp; Status ({deposits.length})
          </h3>

          {deposits.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              No deposit requests submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <th className="p-3 font-bold">Method</th>
                    <th className="p-3 font-bold">Amount</th>
                    <th className="p-3 font-bold">Transaction ID</th>
                    <th className="p-3 font-bold">Date</th>
                    <th className="p-3 font-bold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {deposits.map((dep) => (
                    <tr key={dep.id} className="hover:bg-gray-50/50">
                      <td className="p-3 font-bold text-[#071A33]">{dep.method}</td>
                      <td className="p-3 font-black text-[#071A33]">
                        PKR {Number(dep.amount).toLocaleString()}
                      </td>
                      <td className="p-3 font-mono text-gray-600">{dep.transactionId}</td>
                      <td className="p-3 text-gray-500">
                        {dep.createdAt ? new Date(dep.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="p-3 text-right">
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
                        {dep.rejectReason && (
                          <span className="block text-[11px] text-rose-600 mt-1">
                            {dep.rejectReason}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
