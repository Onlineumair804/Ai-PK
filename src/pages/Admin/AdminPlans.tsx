import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  PackagePlus,
  Trash2,
  Edit2,
  Plus,
  RefreshCw,
  AlertCircle,
  Power,
} from 'lucide-react';
import { Plan } from '../../types';
import {
  fetchPlansFromRtdb,
  savePlanToRtdb,
  togglePlanActiveInRtdb,
  deletePlanFromRtdb,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';

export const AdminPlans: React.FC = () => {
  const { setPlansExternal, showNotification } = useApp();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [durationDays, setDurationDays] = useState('30');
  const [dailyTasks, setDailyTasks] = useState('3');
  const [taskReward, setTaskReward] = useState('40');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [colorTheme, setColorTheme] = useState<Plan['colorTheme']>('navy');
  const [active, setActive] = useState(true);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchPlansFromRtdb();
      setPlans(list);
      setPlansExternal(list);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setPlansExternal]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const resetForm = () => {
    setEditingPlan(null);
    setName('');
    setPrice('');
    setDurationDays('30');
    setDailyTasks('3');
    setTaskReward('40');
    setDescription('');
    setBadge('');
    setFeaturesText('');
    setColorTheme('navy');
    setActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const pPrice = Number(price);
      const pDuration = Number(durationDays);
      const pTasks = Number(dailyTasks);
      const pReward = Number(taskReward);
      const features = featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      await savePlanToRtdb(
        {
          name,
          price: pPrice,
          durationDays: pDuration,
          dailyTasks: pTasks,
          taskReward: pReward,
          dailyEarning: Number((pTasks * pReward).toFixed(2)),
          totalProfit: Number((pTasks * pReward * pDuration).toFixed(2)),
          description,
          active,
          badge: badge.trim() || undefined,
          features,
          colorTheme,
        },
        editingPlan?.id
      );

      showNotification(
        editingPlan ? 'Plan updated in Realtime Database.' : 'New plan saved to Realtime Database.',
        'success'
      );
      resetForm();
      setIsCreating(false);
      await loadPlans();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (plan: Plan) => {
    setEditingPlan(plan);
    setName(plan.name);
    setPrice(String(plan.price));
    setDurationDays(String(plan.durationDays));
    setDailyTasks(String(plan.dailyTasks));
    setTaskReward(
      String(
        plan.taskReward ??
          (plan.dailyTasks > 0 ? Number((plan.dailyEarning / plan.dailyTasks).toFixed(2)) : 0)
      )
    );
    setDescription(plan.description ?? '');
    setBadge(plan.badge ?? '');
    setFeaturesText((plan.features ?? []).join('\n'));
    setColorTheme(plan.colorTheme ?? 'navy');
    setActive(plan.active !== false);
    setIsCreating(true);
  };

  const handleToggleActive = async (plan: Plan) => {
    setError(null);
    try {
      await togglePlanActiveInRtdb(plan);
      showNotification(
        `Plan "${plan.name}" ${plan.active !== false ? 'deactivated' : 'activated'}.`,
        'info'
      );
      await loadPlans();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  const handleDelete = async (plan: Plan) => {
    setError(null);
    try {
      await deletePlanFromRtdb(plan);
      showNotification(`Plan "${plan.name}" deleted.`, 'info');
      await loadPlans();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  const computedDaily = Number(dailyTasks || 0) * Number(taskReward || 0);
  const computedTotal = computedDaily * Number(durationDays || 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <PackagePlus className="w-4 h-4" /> Buy Plan Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Create & Manage Unlimited Plans</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Saved directly to Firebase Realtime Database at /plans. Each future user purchase creates its own independent record allowing multiple active plans simultaneously.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadPlans()}
            disabled={loading}
            className="bg-white/10 hover:bg-white/20 text-[#D4AF37] font-bold px-4 py-3 rounded-xl text-xs border border-[#D4AF37]/40 transition flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setIsCreating((prev) => !prev);
            }}
            className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-5 py-3 rounded-xl text-sm shadow transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{isCreating ? 'Cancel' : 'Create Plan'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Create / Edit Form */}
      {isCreating && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-md border border-gray-100 space-y-6">
          <h3 className="font-black text-[#071A33] text-lg">
            {editingPlan ? `Edit Plan: ${editingPlan.name}` : 'Create New Buy Plan'}
          </h3>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Plan Name</label>
              <input
                type="text"
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. AI Starter Plan"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Price (PKR)</label>
              <input
                type="number"
                min="1"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 1500"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Duration (Days)</label>
              <input
                type="number"
                min="1"
                max="3650"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Daily Task Limit</label>
              <input
                type="number"
                min="1"
                max="100"
                value={dailyTasks}
                onChange={(e) => setDailyTasks(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Task Reward (PKR per task)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={taskReward}
                onChange={(e) => setTaskReward(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Badge (Optional)</label>
              <input
                type="text"
                maxLength={40}
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. Popular"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-gray-700">Plan Description</label>
              <textarea
                rows={2}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Clearly describe the platform access or services included..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Card Accent Theme</label>
              <select
                value={colorTheme}
                onChange={(e) => setColorTheme(e.target.value as Plan['colorTheme'])}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="navy">Navy Blue</option>
                <option value="gold">Luxury Gold</option>
                <option value="emerald">Emerald</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-gray-700">
                Features List (one per line)
              </label>
              <textarea
                rows={3}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder={'3 verified tasks / day\nStandard support access'}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-2 bg-[#071A33]/5 p-4 rounded-2xl text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600">Max Daily Task Reward:</span>
                <span className="font-black text-[#071A33]">PKR {computedDaily.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Max Total (if all tasks verified):</span>
                <span className="font-black text-emerald-700">PKR {computedTotal.toLocaleString()}</span>
              </div>
              <label className="flex items-center gap-2 pt-2 border-t border-gray-200 cursor-pointer font-bold text-[#071A33]">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-[#071A33]"
                />
                <span>Plan is Active</span>
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setIsCreating(false);
                }}
                className="bg-gray-100 text-gray-700 font-bold px-6 py-2.5 rounded-xl text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-6 py-2.5 rounded-xl text-sm shadow disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingPlan ? 'Save Changes' : 'Publish Plan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Plans Table */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="font-black text-[#071A33] text-lg">
          Realtime Database Plans ({plans.length})
        </h3>

        {loading ? (
          <p className="text-xs text-gray-500 py-8 text-center">Loading plans from Realtime Database...</p>
        ) : plans.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">
            No Buy Plans created in Realtime Database yet. Click &ldquo;Create Plan&rdquo; to add your first plan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">Plan</th>
                  <th className="p-3 font-bold">Price</th>
                  <th className="p-3 font-bold">Duration</th>
                  <th className="p-3 font-bold">Daily Limit</th>
                  <th className="p-3 font-bold">Task Reward</th>
                  <th className="p-3 font-bold">Status</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {plans.map((plan) => {
                  const isActive = plan.active !== false;
                  const perTask =
                    plan.taskReward ??
                    (plan.dailyTasks > 0 ? plan.dailyEarning / plan.dailyTasks : 0);
                  return (
                    <tr key={plan.id} className="hover:bg-gray-50/50">
                      <td className="p-3">
                        <span className="font-bold text-[#071A33] block">
                          {plan.name}
                          {plan.badge && (
                            <span className="ml-2 text-[10px] bg-[#D4AF37]/20 text-[#071A33] px-2 py-0.5 rounded font-black">
                              {plan.badge}
                            </span>
                          )}
                        </span>
                        {plan.description && (
                          <span className="text-[11px] text-gray-500 block max-w-xs truncate">
                            {plan.description}
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-black text-[#071A33]">
                        PKR {Number(plan.price).toLocaleString()}
                      </td>
                      <td className="p-3 text-gray-600">{plan.durationDays} days</td>
                      <td className="p-3 text-gray-600">{plan.dailyTasks} / day</td>
                      <td className="p-3 font-bold text-emerald-700">
                        PKR {Number(perTask).toFixed(2)}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(plan)}
                          className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition"
                          title={isActive ? 'Deactivate Plan' : 'Activate Plan'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(plan)}
                          className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
                          title="Edit Plan"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(plan)}
                          className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                          title="Delete Plan"
                        >
                          <Trash2 className="w-4 h-4" />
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
    </div>
  );
};
