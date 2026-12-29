import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  CheckSquare,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  XCircle,
  Send,
  ExternalLink,
} from 'lucide-react';
import { TaskItem } from '../types';
import { buildDailySubmissionKey } from '../services/userService';
import { isSafeHttpUrl } from '../services/adminService';
import { getAuthErrorMessage } from '../services/authService';

export const Tasks: React.FC = () => {
  const {
    purchases,
    tasks,
    taskSubmissions,
    submitTask,
    setCurrentView,
    showNotification,
  } = useApp();

  const [selected, setSelected] = useState<{
    purchaseId: string;
    task: TaskItem;
  } | null>(null);
  const [proofText, setProofText] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePurchases = useMemo(
    () => purchases.filter((p) => p.status === 'active'),
    [purchases]
  );

  const submissionMap = useMemo(() => {
    const map = new Map<string, typeof taskSubmissions[number]>();
    for (const sub of taskSubmissions) {
      map.set(sub.id, sub);
    }
    return map;
  }, [taskSubmissions]);

  const handleOpenSubmit = (purchaseId: string, task: TaskItem) => {
    setSelected({ purchaseId, task });
    setProofText('');
    setProofUrl('');
    setError(null);
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitTask(selected.purchaseId, selected.task, proofText, proofUrl);
      setSelected(null);
      setProofText('');
      setProofUrl('');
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
            <CheckSquare className="w-4 h-4" /> Daily Task Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Verified Earning Tasks</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Submit proof for tasks linked to your eligible active plans. Duplicate daily submissions are blocked automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCurrentView('plans')}
          className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-5 py-2.5 rounded-xl text-sm shadow transition"
        >
          + Browse Plans
        </button>
      </div>

      {/* Instant Reward Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Instant Task Rewards:</strong> Complete any task on your active plan and submit your completion notes to receive the exact task reward directly in your wallet balance immediately (1 claim per task per day).
        </span>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activePurchases.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl text-center border border-gray-100 shadow-sm space-y-4">
          <AlertCircle className="w-12 h-12 text-[#D4AF37] mx-auto" />
          <h3 className="text-xl font-black text-[#071A33]">No Active Plan Found</h3>
          <p className="text-gray-600 text-sm max-w-md mx-auto">
            Only active purchased plans unlock daily tasks. Purchase a plan using your wallet balance to start earning instant task rewards.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('plans')}
            className="bg-[#071A33] text-[#D4AF37] font-bold px-6 py-3 rounded-xl text-sm shadow hover:bg-[#0c284f] transition"
          >
            View Available Plans
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {activePurchases.map((purchase) => {
            const eligibleTasks = tasks.filter(
              (t) =>
                t.active !== false &&
                (t.planId === 'all' || t.planId === purchase.planId)
            );
            const fallbackReward =
              purchase.dailyTasks > 0 ? purchase.dailyEarning / purchase.dailyTasks : 0;

            return (
              <div
                key={purchase.id}
                className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6"
              >
                {/* Plan Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-gray-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black text-[#071A33]">
                        {purchase.planName}
                      </h3>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        Active
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 font-mono">
                      Purchase ID: {purchase.id} &bull; Daily Limit: {purchase.dailyTasks} tasks
                    </p>
                  </div>
                  <div className="bg-[#071A33]/5 px-4 py-2 rounded-2xl text-right">
                    <span className="block text-[11px] text-gray-500">Expires On</span>
                    <span className="text-sm font-black text-[#071A33]">
                      {new Date(purchase.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Tasks List */}
                {eligibleTasks.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">
                    No tasks are currently assigned to this plan.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {eligibleTasks.map((task) => {
                      const dailyKey = buildDailySubmissionKey(purchase.id, task.id);
                      const todaySubmission = submissionMap.get(dailyKey);
                      const displayReward = Number(task.reward ?? fallbackReward);
                      const safeLink = task.link && isSafeHttpUrl(task.link) ? task.link : '';

                      return (
                        <div
                          key={`${purchase.id}_${task.id}`}
                          className={`p-5 rounded-2xl border transition flex flex-col justify-between space-y-4 ${
                            todaySubmission
                              ? 'bg-gray-50 border-gray-200'
                              : 'bg-white border-gray-200 hover:border-[#D4AF37] shadow-sm'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D4AF37]">
                                {task.type.replace(/_/g, ' ')}
                              </span>
                              <span className="text-xs font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                                PKR {displayReward.toFixed(2)}
                              </span>
                            </div>
                            <h4 className="font-bold text-[#071A33] text-sm">{task.title}</h4>
                            <p className="text-xs text-gray-600">{task.description}</p>
                            {safeLink && (
                              <a
                                href={safeLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#071A33] hover:text-[#D4AF37] pt-1"
                              >
                                <span>Open Task Link</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>

                          <div className="pt-2 flex items-center justify-between gap-2 border-t border-gray-100">
                            <span className="text-[11px] text-gray-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Limit: {task.dailyLimit ?? 1}/day
                            </span>

                            {todaySubmission ? (
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full capitalize ${
                                  todaySubmission.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : todaySubmission.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {todaySubmission.status === 'approved' && (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                {todaySubmission.status === 'pending' && (
                                  <Clock className="w-3.5 h-3.5" />
                                )}
                                {todaySubmission.status === 'rejected' && (
                                  <XCircle className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {todaySubmission.status === 'approved'
                                    ? 'Reward Credited'
                                    : `Submitted (${todaySubmission.status})`}
                                </span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenSubmit(purchase.id, task)}
                                className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-4 py-2 rounded-xl text-xs shadow transition flex items-center gap-1.5"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Complete &amp; Claim</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Submission History Table */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="font-black text-[#071A33] text-lg">
          Task Submission History ({taskSubmissions.length})
        </h3>
        {taskSubmissions.length === 0 ? (
          <p className="text-xs text-gray-500 py-6 text-center">
            No task submissions yet. Completed task proofs and review statuses will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">Task</th>
                  <th className="p-3 font-bold">Reward</th>
                  <th className="p-3 font-bold">Submitted</th>
                  <th className="p-3 font-bold">Notes</th>
                  <th className="p-3 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {taskSubmissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-gray-50/50">
                    <td className="p-3">
                      <span className="font-bold text-[#071A33] block">
                        {sub.taskTitle}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">
                        {sub.id}
                      </span>
                    </td>
                    <td className="p-3 font-black text-emerald-700">
                      PKR {Number(sub.reward).toFixed(2)}
                    </td>
                    <td className="p-3 text-gray-500">
                      {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="p-3 text-xs text-gray-600 max-w-xs truncate">
                      {sub.rejectReason ? `Rejected: ${sub.rejectReason}` : sub.proofText || '—'}
                    </td>
                    <td className="p-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                          sub.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : sub.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Proof Submission Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSelected(null)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleSubmitProof}
            className="relative z-10 bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md p-6 space-y-4"
          >
            <div>
              <h3 className="font-black text-[#071A33] text-lg">Complete Task &amp; Claim Reward</h3>
              <p className="text-xs text-gray-500 mt-0.5">{selected.task.title}</p>
              <span className="inline-block mt-2 text-xs font-black bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg">
                Instant Reward: PKR {Number(selected.task.reward ?? 0).toLocaleString()}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Completion Summary / Proof Notes
              </label>
              <textarea
                rows={3}
                required
                maxLength={500}
                value={proofText}
                onChange={(e) => setProofText(e.target.value)}
                placeholder="Describe how you completed this task..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Proof URL (Optional, https://)
              </label>
              <input
                type="url"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? 'Claiming Reward...'
                    : `Complete & Claim PKR ${Number(selected.task.reward ?? 0).toLocaleString()}`}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
