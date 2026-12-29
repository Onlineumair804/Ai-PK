import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Users, Copy, Check, UserPlus, Calendar, Award, Phone } from 'lucide-react';

interface MergedTeamMember {
  uid: string;
  name: string;
  referralCode: string;
  phoneMasked?: string;
  level: 1 | 2 | 3;
  joinedAt: number | string;
  commissionEarned: number;
  commissionCount: number;
}

function toMs(val: number | string | undefined): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export const Invite: React.FC = () => {
  const { user, settings, referralCommissions, teamMembers, transactions } = useApp();
  const [copied, setCopied] = useState(false);
  const [levelFilter, setLevelFilter] = useState<'all' | 1 | 2 | 3>('all');

  const referralCode = user.referralCode || 'PENDING';
  const baseUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://ai-pk-earn.vercel.app';
  const referralLink = `${baseUrl}/?ref=${encodeURIComponent(referralCode)}`;

  const handleCopy = () => {
    if (!user.referralCode) return;
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Fallback commission rows from /transactions so earned referral bonuses always show even before republishing rules
  const effectiveCommissions = useMemo(() => {
    if (referralCommissions.length > 0) return referralCommissions;
    return transactions
      .filter((tx) => tx.type === 'referral_commission' && tx.direction === 'credit')
      .map((tx) => {
        const matchLevel = /L([123])/i.exec(tx.description || '');
        const matchName = /from\s+(.+?)\s*\(TID:/i.exec(tx.description || '');
        const level = (matchLevel ? Number(matchLevel[1]) : 1) as 1 | 2 | 3;
        return {
          id: tx.id,
          userId: tx.userId,
          fromUserId: matchName ? matchName[1].trim() : tx.referenceId || tx.id,
          fromUserName: matchName ? matchName[1].trim() : 'Team Member',
          level,
          amount: Number(tx.amount) || 0,
          source: tx.description || 'Referral commission',
          createdAt: tx.createdAt,
        };
      });
  }, [referralCommissions, transactions]);

  const levelStats = useMemo(() => {
    const stats = {
      1: { count: 0, total: 0 },
      2: { count: 0, total: 0 },
      3: { count: 0, total: 0 },
    };
    for (const c of effectiveCommissions) {
      if (c.level === 1 || c.level === 2 || c.level === 3) {
        stats[c.level].count += 1;
        stats[c.level].total += Number(c.amount) || 0;
      }
    }
    return stats;
  }, [effectiveCommissions]);

  // Merge live /referrals/{referralCode} members with any historical members found in commission records
  const mergedTeam = useMemo<MergedTeamMember[]>(() => {
    const map = new Map<string, MergedTeamMember>();

    for (const member of teamMembers) {
      const key = member.uid;
      if (!key) continue;
      map.set(key, {
        uid: key,
        name: member.name || 'Team Member',
        referralCode: member.referralCode || '—',
        phoneMasked: member.phoneMasked,
        level: member.level || 1,
        joinedAt: member.joinedAt || '',
        commissionEarned: 0,
        commissionCount: 0,
      });
    }

    for (const comm of effectiveCommissions) {
      const key = comm.fromUserId || comm.fromUserName;
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.commissionEarned = Number(
          (existing.commissionEarned + (Number(comm.amount) || 0)).toFixed(2)
        );
        existing.commissionCount += 1;
        if (!existing.joinedAt && comm.createdAt) {
          existing.joinedAt = comm.createdAt;
        }
      } else {
        map.set(key, {
          uid: key,
          name: comm.fromUserName || 'Team Member',
          referralCode: '—',
          level: comm.level || 1,
          joinedAt: comm.createdAt || '',
          commissionEarned: Number(comm.amount) || 0,
          commissionCount: 1,
        });
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => toMs(b.joinedAt) - toMs(a.joinedAt)
    );
  }, [teamMembers, effectiveCommissions]);

  const filteredTeam = useMemo(() => {
    if (levelFilter === 'all') return mergedTeam;
    return mergedTeam.filter((m) => m.level === levelFilter);
  }, [mergedTeam, levelFilter]);

  const totalCommission = useMemo(
    () =>
      effectiveCommissions.reduce(
        (sum, c) => sum + (Number(c.amount) || 0),
        0
      ),
    [effectiveCommissions]
  );

  const l1TeamCount = mergedTeam.filter((m) => m.level === 1).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <Users className="w-4 h-4" /> My Team &amp; Affiliate Program
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Invite Friends &amp; My Team</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Share your unique referral link. Every member who joins with your link appears directly in My Team below.
          </p>
        </div>
        <div className="bg-white/10 p-4 rounded-2xl border border-[#D4AF37]/40 text-center w-full sm:w-auto">
          <span className="block text-xs text-gray-300">Referral Code</span>
          <span className="text-xl font-black text-[#D4AF37] font-mono tracking-wider">
            {referralCode}
          </span>
        </div>
      </div>

      {/* Referral Link Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="font-black text-[#071A33] text-lg">Your Unique Referral Link</h3>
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

      {/* My Team Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#071A33] to-[#0c284f] text-white p-5 rounded-2xl shadow-md border border-[#D4AF37]/30 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-gray-300 uppercase">Total My Team</span>
            <div className="text-3xl font-black text-[#D4AF37] mt-1">{mergedTeam.length}</div>
            <span className="text-[11px] text-gray-300">Joined via your link</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-gray-500 uppercase">Direct (Level 1)</span>
            <div className="text-3xl font-black text-[#071A33] mt-1">{l1TeamCount}</div>
            <span className="text-[11px] text-gray-500">{settings.level1Commission}% commission</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 text-[#B38F27] flex items-center justify-center">
            <UserPlus className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-gray-500 uppercase">Team Commission</span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">
              PKR {totalCommission.toLocaleString()}
            </div>
            <span className="text-[11px] text-gray-500">Total earned from team</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* My Team Members List */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h3 className="font-black text-[#071A33] text-lg flex items-center gap-2">
              <Users className="w-5 h-5 text-[#D4AF37]" />
              <span>My Team ({filteredTeam.length})</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Members registered using your referral link or code.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 1, 2, 3] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  levelFilter === lvl
                    ? 'bg-[#071A33] text-[#D4AF37] shadow'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {lvl === 'all' ? 'All' : `Level ${lvl}`}
              </button>
            ))}
          </div>
        </div>

        {filteredTeam.length === 0 ? (
          <div className="py-10 text-center space-y-2 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            <UserPlus className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-600">No team members yet</p>
            <p className="text-xs text-gray-500 max-w-xs mx-auto">
              Copy and share your referral link above. Anyone who registers with it will appear here in My Team.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filteredTeam.map((member) => (
                <div
                  key={`${member.level}_${member.uid}`}
                  className="p-4 rounded-2xl border border-gray-100 bg-gray-50/70 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#071A33] text-[#D4AF37] font-black text-sm flex items-center justify-center flex-shrink-0">
                        {(member.name || 'M').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#071A33] truncate">{member.name}</p>
                        <p className="text-[11px] font-mono text-gray-500">
                          {member.referralCode}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#D4AF37]/20 text-[#071A33] flex-shrink-0">
                      Level {member.level}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200/70 text-xs">
                    <div className="flex items-center gap-3 text-gray-500">
                      {member.phoneMasked && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {member.phoneMasked}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : '—'}
                      </span>
                    </div>
                    <span className="font-black text-emerald-600">
                      +PKR {member.commissionEarned.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <th className="p-3 font-bold">Member</th>
                    <th className="p-3 font-bold">Phone</th>
                    <th className="p-3 font-bold">Referral Code</th>
                    <th className="p-3 font-bold">Level</th>
                    <th className="p-3 font-bold">Joined Date</th>
                    <th className="p-3 font-bold text-right">Commission Earned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredTeam.map((member) => (
                    <tr key={`${member.level}_${member.uid}`} className="hover:bg-gray-50/50">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#071A33] text-[#D4AF37] font-black text-xs flex items-center justify-center flex-shrink-0">
                            {(member.name || 'M').charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-[#071A33]">{member.name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-gray-600 font-mono text-xs">
                        {member.phoneMasked || '—'}
                      </td>
                      <td className="p-3 font-mono text-xs text-gray-600">
                        {member.referralCode}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#D4AF37]/20 text-[#071A33]">
                          Level {member.level}
                        </span>
                      </td>
                      <td className="p-3 text-gray-500">
                        {member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="p-3 text-right font-black text-emerald-600">
                        +PKR {member.commissionEarned.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 3-Level Commission Rates & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
            Referral Commission History ({effectiveCommissions.length})
          </h3>
          <span className="text-[11px] text-gray-400">
            Credited automatically on approved deposits
          </span>
        </div>

        {effectiveCommissions.length === 0 ? (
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
                {effectiveCommissions.map((item) => (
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
