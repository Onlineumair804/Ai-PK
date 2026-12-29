import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { Share2, Save, RefreshCw, AlertCircle, Users } from 'lucide-react';
import {
  fetchReferralCommissionsForAdmin,
  fetchSettingsFromRtdb,
  saveSettingsToRtdb,
  syncAllReferralsIndexForAdmin,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';
import { ReferralCommission } from '../../types';

export const AdminReferrals: React.FC = () => {
  const { settings, setSettingsExternal, showNotification } = useApp();
  const [level1, setLevel1] = useState(String(settings.level1Commission));
  const [level2, setLevel2] = useState(String(settings.level2Commission));
  const [level3, setLevel3] = useState(String(settings.level3Commission));
  const [commissions, setCommissions] = useState<ReferralCommission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingTeam, setSyncingTeam] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [remoteSettings, list] = await Promise.all([
        fetchSettingsFromRtdb(),
        fetchReferralCommissionsForAdmin(),
      ]);
      if (remoteSettings) {
        setSettingsExternal(remoteSettings);
        setLevel1(String(remoteSettings.level1Commission));
        setLevel2(String(remoteSettings.level2Commission));
        setLevel3(String(remoteSettings.level3Commission));
      }
      setCommissions(list);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setSettingsExternal]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const saved = await saveSettingsToRtdb(
        {
          ...settings,
          level1Commission: Number(level1),
          level2Commission: Number(level2),
          level3Commission: Number(level3),
        },
        'referral_settings'
      );
      setSettingsExternal(saved);
      showNotification('3-level referral rates saved to Realtime Database.', 'success');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSyncTeam = async () => {
    setSyncingTeam(true);
    setError(null);
    try {
      const result = await syncAllReferralsIndexForAdmin();
      showNotification(
        result.syncedCount > 0
          ? `Synced ${result.syncedCount} referred member(s) into My Team.`
          : 'No referred users found to sync yet.',
        'success'
      );
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSyncingTeam(false);
    }
  };

  const totalPaid = commissions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const level1Count = commissions.filter((c) => c.level === 1).length;
  const level2Count = commissions.filter((c) => c.level === 2).length;
  const level3Count = commissions.filter((c) => c.level === 3).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <Share2 className="w-4 h-4" /> Referral Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">3-Level Referral Settings</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Configure transparent referral commission percentages stored in Realtime Database and inspect recorded commission history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleSyncTeam()}
            disabled={syncingTeam || loading}
            className="bg-white/10 hover:bg-white/20 text-white border border-[#D4AF37]/50 font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
          >
            <Users className="w-4 h-4 text-[#D4AF37]" />
            <span>{syncingTeam ? 'Syncing...' : 'Sync Existing Team'}</span>
          </button>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Commission Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Total Commissions</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">
            PKR {totalPaid.toLocaleString()}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Level 1 Payouts</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">{level1Count}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Level 2 Payouts</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">{level2Count}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <span className="text-xs font-bold text-gray-500 uppercase">Level 3 Payouts</span>
          <div className="text-xl sm:text-2xl font-black text-[#071A33] mt-1">{level3Count}</div>
        </div>
      </div>

      {/* Editable Rates */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-5">
        <h3 className="font-black text-[#071A33] text-lg">Commission Percentages (0% – 50%)</h3>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700">Level 1 Commission (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.1"
              value={level1}
              onChange={(e) => setLevel1(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700">Level 2 Commission (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.1"
              value={level2}
              onChange={(e) => setLevel2(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700">Level 3 Commission (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.1"
              value={level3}
              onChange={(e) => setLevel3(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              required
            />
          </div>

          <div className="sm:col-span-3 flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-8 py-3 rounded-xl text-sm shadow transition flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Referral Rates'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Commission History */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <h3 className="font-black text-[#071A33] text-lg">
            Referral Transaction History ({commissions.length})
          </h3>
          <span className="text-[11px] text-gray-400">
            Credited automatically when a referred member&apos;s deposit is approved
          </span>
        </div>

        {loading ? (
          <p className="text-xs text-gray-500 py-8 text-center">Loading referral history...</p>
        ) : commissions.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No referral commission payouts recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">Recipient UID</th>
                  <th className="p-3 font-bold">From User</th>
                  <th className="p-3 font-bold">Level</th>
                  <th className="p-3 font-bold">Source</th>
                  <th className="p-3 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {commissions.map((item) => (
                  <tr key={`${item.userId}_${item.id}`} className="hover:bg-gray-50/50">
                    <td className="p-3 font-mono text-xs text-gray-600">{item.userId}</td>
                    <td className="p-3 font-bold text-[#071A33]">{item.fromUserName}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-[#D4AF37]/20 text-[#071A33] font-bold text-[11px]">
                        Level {item.level}
                      </span>
                    </td>
                    <td className="p-3 text-gray-600">{item.source}</td>
                    <td className="p-3 text-right font-black text-emerald-700">
                      PKR +{Number(item.amount).toLocaleString()}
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
