import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Users, Copy, Check, AlertCircle } from 'lucide-react';

export const Invite: React.FC = () => {
  const { user, settings, referralCommissions } = useApp();
  const [copied, setCopied] = useState(false);

  const referralCode = user.referralCode || 'PENDING';
  const baseUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://ai.pk.design';
  const referralLink = `${baseUrl}/?ref=${encodeURIComponent(referralCode)}`;

  const handleCopy = () => {
    if (!user.referralCode) return;
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const levelStats = useMemo(() => {
    const stats = {
      1: { count: 0, total: 0 },
      2: { count: 0, total: 0 },
      3: { count: 0, total: 0 },
    };
    for (const c of referralCommissions) {
      if (c.level === 1 || c.level === 2 || c.level === 3) {
        stats[c.level].count += 1;
        stats[c.level].total += Number(c.amount) || 0;
      }
    }
    return stats;
  }, [referralCommissions]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <Users className="w-4 h-4" /> Affiliate Program
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Invite Friends &amp; Earn Commission</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Share your unique referral link. Commissions are calculated across 3 levels solely from verified eligible revenue.
          </p>
        </div>
        <div className="bg-white/10 p-4 rounded-2xl border border-[#D4AF37]/40 text-center">
          <span className="block text-xs text-gray-300">Referral Code</span>
          <span className="text-xl font-black text-[#D4AF37] font-mono tracking-wider">
            {referralCode}
          </span>
        </div>
      </div>

      {/* Honest Referral Policy Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Commission Verification Policy:</strong> Self-referrals and duplicate reward claims are blocked in database rules. Commissions are written only to <code>/referralCommissions</code> by a trusted server-side verifier after confirmed eligible revenue—never for signups or unverified deposits alone.
        </span>
      </div>

      {/* Referral Link Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="font-black text-[#071A33] text-lg">Your Unique Referral Link</h3>
        <p className="text-xs text-gray-500">
          Share this link with prospective members to associate them with your referral code during registration.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            readOnly
            value={referralLink}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-[#071A33] font-mono focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            disabled={!user.referralCode}
            className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-6 py-3 rounded-xl text-sm shadow transition flex items-center justify-center gap-2 flex-shrink-0 disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3-Level Commission Rates & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Level 1 */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-gray-500 uppercase">Level 1 Referrals</span>
            <span className="bg-[#D4AF37]/20 text-[#071A33] text-xs font-black px-2.5 py-1 rounded-full">
              {settings.level1Commission}% Rate
            </span>
          </div>
          <div className="text-2xl font-black text-[#071A33]">
            PKR {levelStats[1].total.toLocaleString()}
          </div>
          <p className="text-xs text-gray-500">
            {levelStats[1].count} verified commission record{levelStats[1].count === 1 ? '' : 's'}
          </p>
        </div>

        {/* Level 2 */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-gray-500 uppercase">Level 2 Referrals</span>
            <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-2.5 py-1 rounded-full">
              {settings.level2Commission}% Rate
            </span>
          </div>
          <div className="text-2xl font-black text-[#071A33]">
            PKR {levelStats[2].total.toLocaleString()}
          </div>
          <p className="text-xs text-gray-500">
            {levelStats[2].count} verified commission record{levelStats[2].count === 1 ? '' : 's'}
          </p>
        </div>

        {/* Level 3 */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-gray-500 uppercase">Level 3 Referrals</span>
            <span className="bg-[#071A33]/10 text-[#071A33] text-xs font-black px-2.5 py-1 rounded-full">
              {settings.level3Commission}% Rate
            </span>
          </div>
          <div className="text-2xl font-black text-[#071A33]">
            PKR {levelStats[3].total.toLocaleString()}
          </div>
          <p className="text-xs text-gray-500">
            {levelStats[3].count} verified commission record{levelStats[3].count === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Referral Commission History */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <h3 className="font-black text-[#071A33] text-lg">
            Referral Commission History ({referralCommissions.length})
          </h3>
          <span className="text-[11px] text-gray-400">
            Read-only ledger from /referralCommissions
          </span>
        </div>

        {referralCommissions.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No verified referral commissions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">Commission ID</th>
                  <th className="p-3 font-bold">From Member</th>
                  <th className="p-3 font-bold">Level</th>
                  <th className="p-3 font-bold">Source</th>
                  <th className="p-3 font-bold">Date</th>
                  <th className="p-3 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {referralCommissions.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50">
                    <td className="p-3 font-mono text-xs text-gray-500">{item.id}</td>
                    <td className="p-3 font-bold text-[#071A33]">
                      {item.fromUserName || item.fromUserId}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#D4AF37]/20 text-[#071A33]">
                        Level {item.level}
                      </span>
                    </td>
                    <td className="p-3 text-gray-600">{item.source}</td>
                    <td className="p-3 text-gray-500">
                      {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="p-3 text-right font-black text-emerald-600">
                      +PKR {Number(item.amount).toLocaleString()}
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
