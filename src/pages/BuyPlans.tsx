import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Package,
  CheckCircle2,
  Zap,
  Clock,
  XCircle,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { getAuthErrorMessage } from '../services/authService';

export const BuyPlans: React.FC = () => {
  const {
    plans,
    purchases,
    purchaseRequests,
    user,
    spendableBalance,
    pendingWithdrawalTotal,
    buyPlanNow,
    setCurrentView,
    showNotification,
  } = useApp();
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeCatalogPlans = plans.filter((p) => p.active !== false);

  const handleBuyPlan = async (planId: string) => {
    const plan = activeCatalogPlans.find((p) => p.id === planId);
    if (!plan) return;

    if (spendableBalance < plan.price) {
      const shortfall = Number((plan.price - spendableBalance).toFixed(2));
      const msg =
        pendingWithdrawalTotal > 0
          ? `Insufficient available balance. PKR ${pendingWithdrawalTotal.toLocaleString()} is held for pending withdrawal(s), leaving PKR ${spendableBalance.toLocaleString()}. Deposit PKR ${shortfall.toLocaleString()} more to purchase "${plan.name}".`
          : `No Balance — Insufficient Balance! "${plan.name}" costs PKR ${plan.price.toLocaleString()}, your balance is PKR ${spendableBalance.toLocaleString()}. Deposit PKR ${shortfall.toLocaleString()} more to purchase this plan.`;
      setError(msg);
      showNotification(msg, 'error');
      return;
    }

    setBusyPlanId(planId);
    setError(null);
    try {
      await buyPlanNow(planId);
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      setError(msg);
      showNotification(msg, 'error');
    } finally {
      setBusyPlanId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-[#071A33] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#D4AF37]/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40 mb-2">
            <Zap className="w-4 h-4 text-[#D4AF37]" /> AI PK EARN Service Plans
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Buy &amp; Activate Service Plans</h1>
          <p className="text-gray-300 text-sm mt-1 max-w-xl">
            Plans can only be purchased when your available wallet balance covers the full plan price. Active plans unlock daily tasks with instant rewards.
          </p>
        </div>
        <div className="bg-white/10 px-4 py-3 rounded-2xl border border-[#D4AF37]/40 text-right">
          <span className="block text-xs text-gray-300">Available Wallet Balance</span>
          <span className="text-lg font-black text-[#D4AF37]">
            PKR {spendableBalance.toLocaleString()}
          </span>
          {pendingWithdrawalTotal > 0 && (
            <span className="block text-[11px] text-amber-300">
              Pending Withdraw: -PKR {pendingWithdrawalTotal.toLocaleString()}
            </span>
          )}
          {user.pendingBalance > 0 && (
            <span className="block text-[11px] text-amber-300">
              Pending: PKR {user.pendingBalance.toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('deposit')}
            className="bg-[#071A33] text-[#D4AF37] font-bold px-4 py-2 rounded-xl text-xs whitespace-nowrap hover:bg-[#0c284f] transition"
          >
            Deposit Funds
          </button>
        </div>
      )}

      {/* Plans Grid */}
      {activeCatalogPlans.length === 0 ? (
        <div className="bg-white p-10 rounded-3xl text-center border border-gray-100 shadow-sm text-xs text-gray-500">
          No active service plans are currently available. Please check back later.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {activeCatalogPlans.map((plan) => {
            const canAfford = spendableBalance >= plan.price;
            const isBusy = busyPlanId === plan.id;

            return (
              <div
                key={plan.id}
                className="bg-white rounded-3xl shadow-md border border-gray-100 flex flex-col justify-between overflow-hidden hover:shadow-xl transition relative group"
              >
                {plan.badge && (
                  <div className="absolute top-0 right-0 bg-[#071A33] text-[#D4AF37] text-[10px] font-black px-3 py-1 rounded-bl-xl tracking-wider shadow">
                    {plan.badge}
                  </div>
                )}

                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="text-lg font-black text-[#071A33]">{plan.name}</h3>
                    {plan.description && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {plan.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl sm:text-3xl font-black text-[#071A33]">
                        PKR {plan.price.toLocaleString()}
                      </span>
                      <span className="text-xs text-gray-500 font-semibold">
                        / {plan.durationDays} days
                      </span>
                    </div>
                  </div>

                  <div className="bg-[#071A33]/5 p-3.5 rounded-2xl space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Daily Tasks:</span>
                      <span className="font-bold text-[#071A33]">{plan.dailyTasks} Tasks</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Est. Daily Task Value:</span>
                      <span className="font-bold text-emerald-600">
                        PKR {plan.dailyEarning.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-2">
                      <span className="text-gray-600 font-semibold">Max Task Cap:</span>
                      <span className="font-black text-[#071A33]">
                        PKR {plan.totalProfit.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs text-gray-600">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#D4AF37] flex-shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 pt-0 space-y-2">
                  {!canAfford ? (
                    <>
                      <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-3 py-2 text-[11px] space-y-0.5">
                        <p className="font-black">No Balance / Insufficient Balance</p>
                        <p>
                          Balance: PKR {spendableBalance.toLocaleString()} &bull; Need PKR{' '}
                          {Number((plan.price - spendableBalance).toFixed(2)).toLocaleString()} more
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleBuyPlan(plan.id)}
                        className="w-full py-2.5 rounded-xl font-bold text-xs bg-gray-100 text-gray-500 border border-gray-200 flex items-center justify-center gap-1.5 hover:bg-gray-200 transition"
                      >
                        <XCircle className="w-4 h-4 text-rose-500" />
                        <span>No Balance — Cannot Buy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentView('deposit')}
                        className="w-full py-2.5 rounded-xl font-bold text-xs bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] shadow transition"
                      >
                        Deposit Funds
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleBuyPlan(plan.id)}
                      className="w-full py-3 rounded-xl font-bold text-sm shadow transition flex items-center justify-center gap-2 disabled:opacity-50 bg-[#071A33] text-[#D4AF37] hover:bg-[#0c284f]"
                    >
                      <Package className="w-4 h-4" />
                      <span>{isBusy ? 'Activating Plan...' : 'Buy Plan Now'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pending Plan Purchase Requests */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <h3 className="font-black text-[#071A33] text-lg">
          Plan Activation Requests ({purchaseRequests.length})
        </h3>
        {purchaseRequests.length === 0 ? (
          <p className="text-xs text-gray-500 py-6 text-center">
            No plan requests submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">Request ID</th>
                  <th className="p-3 font-bold">Plan</th>
                  <th className="p-3 font-bold">Price</th>
                  <th className="p-3 font-bold">Duration</th>
                  <th className="p-3 font-bold">Date</th>
                  <th className="p-3 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {purchaseRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-gray-50/50">
                    <td className="p-3 font-mono text-xs text-gray-500">{req.id}</td>
                    <td className="p-3 font-bold text-[#071A33]">{req.planName}</td>
                    <td className="p-3 font-black text-[#071A33]">
                      PKR {Number(req.price).toLocaleString()}
                    </td>
                    <td className="p-3 text-gray-600">{req.durationDays} days</td>
                    <td className="p-3 text-gray-500">
                      {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="p-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : req.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                        {req.status === 'pending' && <Clock className="w-3 h-3" />}
                        {req.status === 'rejected' && <XCircle className="w-3 h-3" />}
                        <span className="capitalize">{req.status}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Purchased Plans History (active, expired, completed, cancelled) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <h3 className="font-black text-[#071A33] text-lg">
            My Purchased Plans ({purchases.length})
          </h3>
          <span className="text-[11px] text-gray-400">
            Active and past plans purchased from your wallet
          </span>
        </div>

        {purchases.length === 0 ? (
          <p className="text-xs text-gray-500 py-6 text-center">
            No activated plans yet. Deposit funds to match a plan price, then click &quot;Buy Plan Now&quot; to activate instantly.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 border-b border-gray-100">
                  <th className="p-3 font-bold">Purchase ID</th>
                  <th className="p-3 font-bold">Plan</th>
                  <th className="p-3 font-bold">Price Paid</th>
                  <th className="p-3 font-bold">Start &amp; Expiry</th>
                  <th className="p-3 font-bold">Daily Tasks</th>
                  <th className="p-3 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/50">
                    <td className="p-3 font-mono text-xs text-gray-500">{p.id}</td>
                    <td className="p-3 font-bold text-[#071A33]">{p.planName}</td>
                    <td className="p-3 font-black text-[#071A33]">
                      PKR {Number(p.pricePaid).toLocaleString()}
                    </td>
                    <td className="p-3 text-xs text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#D4AF37]" />
                        {new Date(p.startDate).toLocaleDateString()} &rarr;{' '}
                        {new Date(p.expiryDate).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="p-3 text-gray-700 font-semibold">
                      {p.tasksCompletedToday} / {p.dailyTasks}
                    </td>
                    <td className="p-3 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                          p.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.status === 'expired'
                            ? 'bg-gray-200 text-gray-700'
                            : p.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-[#071A33]/10 text-[#071A33]'
                        }`}
                      >
                        {p.status}
                      </span>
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
