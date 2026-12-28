import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  CheckSquare,
  Plus,
  Trash2,
  Edit2,
  Power,
  RefreshCw,
  AlertCircle,
  Check,
  X,
} from 'lucide-react';
import { Plan, TaskItem, TaskSubmission } from '../../types';
import {
  fetchPlansFromRtdb,
  fetchTasksFromRtdb,
  saveTaskToRtdb,
  toggleTaskActiveInRtdb,
  deleteTaskFromRtdb,
  fetchTaskSubmissionsForAdmin,
  reviewTaskSubmission,
} from '../../services/adminService';
import { getAuthErrorMessage } from '../../services/authService';

export const AdminTasks: React.FC = () => {
  const { setTasksExternal, showNotification } = useApp();
  const [activeTab, setActiveTab] = useState<'tasks' | 'submissions'>('tasks');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [planId, setPlanId] = useState('all');
  const [reward, setReward] = useState('40');
  const [dailyLimit, setDailyLimit] = useState('1');
  const [type, setType] = useState<TaskItem['type']>('ai_prompt');
  const [link, setLink] = useState('');
  const [active, setActive] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [planList, taskList, subList] = await Promise.all([
        fetchPlansFromRtdb(),
        fetchTasksFromRtdb(),
        fetchTaskSubmissionsForAdmin(),
      ]);
      setPlans(planList);
      setTasks(taskList);
      setSubmissions(subList);
      setTasksExternal(taskList);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setTasksExternal]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const resetForm = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setPlanId('all');
    setReward('40');
    setDailyLimit('1');
    setType('ai_prompt');
    setLink('');
    setActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveTaskToRtdb(
        {
          planId,
          title,
          description,
          reward: Number(reward),
          dailyLimit: Number(dailyLimit),
          active,
          type,
          link: link.trim() || undefined,
        },
        editingTask?.id
      );
      showNotification(
        editingTask ? 'Task updated in Realtime Database.' : 'Task saved to Realtime Database.',
        'success'
      );
      resetForm();
      setIsCreating(false);
      await loadAll();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (task: TaskItem) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setPlanId(task.planId || 'all');
    setReward(String(task.reward));
    setDailyLimit(String(task.dailyLimit ?? 1));
    setType(task.type);
    setLink(task.link ?? '');
    setActive(task.active !== false);
    setIsCreating(true);
    setActiveTab('tasks');
  };

  const handleToggle = async (task: TaskItem) => {
    setError(null);
    try {
      await toggleTaskActiveInRtdb(task);
      showNotification(
        `Task "${task.title}" ${task.active !== false ? 'disabled' : 'enabled'}.`,
        'info'
      );
      await loadAll();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  const handleDelete = async (task: TaskItem) => {
    setError(null);
    try {
      await deleteTaskFromRtdb(task);
      showNotification(`Task "${task.title}" deleted.`, 'info');
      await loadAll();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  const handleReviewSubmission = async (
    sub: TaskSubmission,
    decision: 'approved' | 'rejected'
  ) => {
    setError(null);
    try {
      await reviewTaskSubmission(sub, decision);
      showNotification(
        `Submission marked ${decision}. Wallet credit requires server-side verification.`,
        decision === 'approved' ? 'success' : 'info'
      );
      await loadAll();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    }
  };

  const getPlanLabel = (id: string) => {
    if (!id || id === 'all') return 'All Active Plans';
    const found = plans.find((p) => p.id === id);
    return found ? found.name : id;
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <CheckSquare className="w-4 h-4" /> Task Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Tasks & Submission Reviews</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Assign tasks to specific Buy Plans, configure rewards and daily limits, toggle availability, and review submissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            className="bg-white/10 hover:bg-white/20 text-[#D4AF37] font-bold px-4 py-3 rounded-xl text-xs border border-[#D4AF37]/40 transition flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setActiveTab('tasks');
              setIsCreating((prev) => !prev);
            }}
            className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-5 py-3 rounded-xl text-sm shadow transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{isCreating ? 'Cancel' : 'Create Task'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('tasks')}
          className={`px-5 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'tasks'
              ? 'bg-[#071A33] text-[#D4AF37] shadow'
              : 'text-gray-600 hover:text-[#071A33]'
          }`}
        >
          Tasks ({tasks.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`px-5 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'submissions'
              ? 'bg-[#071A33] text-[#D4AF37] shadow'
              : 'text-gray-600 hover:text-[#071A33]'
          }`}
        >
          Submissions ({pendingCount} pending)
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'tasks' && isCreating && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-md border border-gray-100 space-y-6">
          <h3 className="font-black text-[#071A33] text-lg">
            {editingTask ? `Edit Task: ${editingTask.title}` : 'Create New Task'}
          </h3>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-gray-700">Task Title</label>
              <input
                type="text"
                minLength={2}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Verify AI Prompt Quality"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Assign to Buy Plan</label>
              <select
                value={planId}
                onChange={(e) => setPlanId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="all">All Active Plans</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
              <label className="text-xs font-bold text-gray-700">Task Description</label>
              <textarea
                rows={3}
                minLength={2}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Clear verification instructions for users..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Reward (PKR)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={reward}
                onChange={(e) => setReward(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-bold text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Daily Limit</label>
              <input
                type="number"
                min="1"
                max="1000"
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Task Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TaskItem['type'])}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="ai_prompt">AI Verification</option>
                <option value="social">Social Engagement</option>
                <option value="view">Content Audit</option>
                <option value="share">Share Task</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-gray-700">
                Task URL (Optional, https:// or http://)
              </label>
              <input
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#071A33]">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-[#071A33]"
                />
                <span>Task Enabled</span>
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
                {saving ? 'Saving...' : editingTask ? 'Save Changes' : 'Publish Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'tasks' ? (
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
          <h3 className="font-black text-[#071A33] text-lg">
            Realtime Database Tasks ({tasks.length})
          </h3>
          {loading ? (
            <p className="text-xs text-gray-500 py-8 text-center">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              No tasks created in Realtime Database yet.
            </p>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => {
                const isEnabled = task.active !== false;
                return (
                  <div
                    key={task.id}
                    className="p-4 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase text-[#D4AF37] tracking-wider">
                          {getPlanLabel(task.planId)}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isEnabled
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {isEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          Limit: {task.dailyLimit ?? 1}/day
                        </span>
                      </div>
                      <h4 className="font-bold text-[#071A33] text-sm">{task.title}</h4>
                      <p className="text-xs text-gray-600">{task.description}</p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="font-black text-emerald-700 text-sm mr-2">
                        PKR +{Number(task.reward).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleToggle(task)}
                        className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 transition"
                        title={isEnabled ? 'Disable Task' : 'Enable Task'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        className="p-2 rounded-xl bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 transition"
                        title="Edit Task"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(task)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                        title="Delete Task"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h3 className="font-black text-[#071A33] text-lg">
              Task Submissions ({submissions.length})
            </h3>
            <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full font-medium">
              Review updates status only; wallet credit requires server-side verifier.
            </span>
          </div>

          {loading ? (
            <p className="text-xs text-gray-500 py-8 text-center">Loading submissions...</p>
          ) : submissions.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">
              No task submissions recorded in Realtime Database yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                    <th className="p-3 font-bold">User</th>
                    <th className="p-3 font-bold">Task</th>
                    <th className="p-3 font-bold">Reward</th>
                    <th className="p-3 font-bold">Status</th>
                    <th className="p-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {submissions.map((sub) => (
                    <tr key={`${sub.userId}_${sub.id}`} className="hover:bg-gray-50/50">
                      <td className="p-3">
                        <span className="font-bold text-[#071A33] block">
                          {sub.userName || 'User'}
                        </span>
                        <span className="text-[11px] font-mono text-gray-400">
                          {sub.userId}
                        </span>
                      </td>
                      <td className="p-3 text-gray-700">{sub.taskTitle}</td>
                      <td className="p-3 font-black text-emerald-700">
                        PKR {Number(sub.reward).toLocaleString()}
                      </td>
                      <td className="p-3 capitalize font-bold text-xs">{sub.status}</td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        {sub.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleReviewSubmission(sub, 'approved')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReviewSubmission(sub, 'rejected')}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs inline-flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
