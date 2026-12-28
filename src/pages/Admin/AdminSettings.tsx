import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { Settings, Save, RefreshCw, AlertCircle } from 'lucide-react';
import {
  fetchSettingsFromRtdb,
  saveSettingsToRtdb,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';

export const AdminSettings: React.FC = () => {
  const { settings, setSettingsExternal, showNotification } = useApp();

  const [siteName, setSiteName] = useState(settings.siteName ?? 'AI.PK.DESIGN');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl ?? '');
  const [minWithdrawal, setMinWithdrawal] = useState(String(settings.minWithdrawal));
  const [maxWithdrawal, setMaxWithdrawal] = useState(String(settings.maxWithdrawal ?? 50000));
  const [minDeposit, setMinDeposit] = useState(String(settings.minDeposit ?? 500));
  const [maxDeposit, setMaxDeposit] = useState(String(settings.maxDeposit ?? 100000));
  const [withdrawalFeePercent, setWithdrawalFeePercent] = useState(
    String(settings.withdrawalFeePercent ?? 0)
  );
  const [jazzCashAccount, setJazzCashAccount] = useState(settings.jazzCashAccount);
  const [jazzCashName, setJazzCashName] = useState(settings.jazzCashName);
  const [easypaisaAccount, setEasypaisaAccount] = useState(settings.easypaisaAccount);
  const [easypaisaName, setEasypaisaName] = useState(settings.easypaisaName);
  const [whatsappGroup, setWhatsappGroup] = useState(settings.whatsappGroup);
  const [telegramChannel, setTelegramChannel] = useState(settings.telegramChannel);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [level1Commission, setLevel1Commission] = useState(String(settings.level1Commission));
  const [level2Commission, setLevel2Commission] = useState(String(settings.level2Commission));
  const [level3Commission, setLevel3Commission] = useState(String(settings.level3Commission));
  const [maintenanceMode, setMaintenanceMode] = useState(Boolean(settings.maintenanceMode));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const remote = await fetchSettingsFromRtdb();
      if (remote) {
        setSettingsExternal(remote);
        setSiteName(remote.siteName ?? 'AI.PK.DESIGN');
        setLogoUrl(remote.logoUrl ?? '');
        setMinWithdrawal(String(remote.minWithdrawal));
        setMaxWithdrawal(String(remote.maxWithdrawal ?? 0));
        setMinDeposit(String(remote.minDeposit ?? 500));
        setMaxDeposit(String(remote.maxDeposit ?? 0));
        setWithdrawalFeePercent(String(remote.withdrawalFeePercent ?? 0));
        setJazzCashAccount(remote.jazzCashAccount ?? '');
        setJazzCashName(remote.jazzCashName ?? '');
        setEasypaisaAccount(remote.easypaisaAccount ?? '');
        setEasypaisaName(remote.easypaisaName ?? '');
        setWhatsappGroup(remote.whatsappGroup ?? '');
        setTelegramChannel(remote.telegramChannel ?? '');
        setSupportEmail(remote.supportEmail ?? '');
        setLevel1Commission(String(remote.level1Commission));
        setLevel2Commission(String(remote.level2Commission));
        setLevel3Commission(String(remote.level3Commission));
        setMaintenanceMode(Boolean(remote.maintenanceMode));
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setSettingsExternal]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const saved = await saveSettingsToRtdb(
        {
          siteName,
          logoUrl,
          minWithdrawal: Number(minWithdrawal),
          maxWithdrawal: Number(maxWithdrawal),
          minDeposit: Number(minDeposit),
          maxDeposit: Number(maxDeposit),
          withdrawalFeePercent: Number(withdrawalFeePercent),
          jazzCashAccount,
          jazzCashName,
          easypaisaAccount,
          easypaisaName,
          whatsappGroup,
          telegramChannel,
          supportEmail,
          level1Commission: Number(level1Commission),
          level2Commission: Number(level2Commission),
          level3Commission: Number(level3Commission),
          maintenanceMode,
        },
        'website_settings'
      );
      setSettingsExternal(saved);
      showNotification('Website settings saved to Firebase Realtime Database.', 'success');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <Settings className="w-4 h-4" /> Website Settings
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Platform Configuration</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Manage branding, deposit/withdrawal limits, JazzCash/Easypaisa details, WhatsApp support, referral rates, and maintenance mode.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSettings()}
          disabled={loading}
          className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-4 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Reload</span>
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Branding & Maintenance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Website Name</label>
              <input
                type="text"
                minLength={2}
                maxLength={80}
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Logo URL (Optional, https://)
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Limits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 pt-4 border-t border-gray-100">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Min Deposit (PKR)</label>
              <input
                type="number"
                min="0"
                value={minDeposit}
                onChange={(e) => setMinDeposit(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Max Deposit (PKR, 0=No Limit)</label>
              <input
                type="number"
                min="0"
                value={maxDeposit}
                onChange={(e) => setMaxDeposit(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Min Withdrawal (PKR)</label>
              <input
                type="number"
                min="0"
                value={minWithdrawal}
                onChange={(e) => setMinWithdrawal(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Max Withdrawal (PKR, 0=No Limit)</label>
              <input
                type="number"
                min="0"
                value={maxWithdrawal}
                onChange={(e) => setMaxWithdrawal(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Withdrawal Fee (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.1"
                value={withdrawalFeePercent}
                onChange={(e) => setWithdrawalFeePercent(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Merchant Accounts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-gray-100">
            <div className="space-y-3">
              <h3 className="font-bold text-[#071A33] text-sm">JazzCash Merchant Details</h3>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Account Title</label>
                <input
                  type="text"
                  maxLength={100}
                  value={jazzCashName}
                  onChange={(e) => setJazzCashName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Account Number</label>
                <input
                  type="text"
                  maxLength={40}
                  value={jazzCashAccount}
                  onChange={(e) => setJazzCashAccount(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-bold text-[#071A33] text-sm">Easypaisa Merchant Details</h3>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Account Title</label>
                <input
                  type="text"
                  maxLength={100}
                  value={easypaisaName}
                  onChange={(e) => setEasypaisaName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Account Number</label>
                <input
                  type="text"
                  maxLength={40}
                  value={easypaisaAccount}
                  onChange={(e) => setEasypaisaAccount(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>
          </div>

          {/* Support Links */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4 border-t border-gray-100">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">WhatsApp Support Link</label>
              <input
                type="url"
                value={whatsappGroup}
                onChange={(e) => setWhatsappGroup(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Telegram Channel Link</label>
              <input
                type="url"
                value={telegramChannel}
                onChange={(e) => setTelegramChannel(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Support Email</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Referral Commission Rates */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4 border-t border-gray-100">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Level 1 Referral (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.1"
                value={level1Commission}
                onChange={(e) => setLevel1Commission(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Level 2 Referral (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.1"
                value={level2Commission}
                onChange={(e) => setLevel2Commission(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Level 3 Referral (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.1"
                value={level3Commission}
                onChange={(e) => setLevel3Commission(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Maintenance Mode */}
          <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-50 p-4 rounded-2xl">
            <div>
              <h4 className="font-bold text-[#071A33] text-sm">Maintenance Mode</h4>
              <p className="text-xs text-gray-500">
                When enabled, ordinary users see a maintenance banner on the user site while admins retain full access to /admin.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-xs text-[#071A33]">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="w-4 h-4 accent-[#071A33]"
              />
              <span>{maintenanceMode ? 'Enabled' : 'Disabled'}</span>
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-8 py-3 rounded-xl text-sm shadow transition flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Platform Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
