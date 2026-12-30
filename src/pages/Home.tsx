import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Wallet, TrendingUp, Package, Users, 
  ArrowRight, ShieldCheck, ArrowDownCircle, ArrowUpCircle, CheckCircle2 
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const Home: React.FC = () => {
  const {
    user,
    spendableBalance,
    pendingWithdrawalTotal,
    purchases,
    teamMembers,
    setCurrentView,
  } = useApp();

  const activePurchases = purchases.filter(p => p.status === 'active');
  const activePlanCount = activePurchases.length;
  const inactivePlanCount = purchases.filter(p => p.status !== 'active').length;

  return (
    <div className="space-y-6 pb-12">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#071A33] to-[#0c284f] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-[#D4AF37]/30 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-[#D4AF37]/15 to-transparent pointer-events-none"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="flex-shrink-0 flex justify-center sm:justify-start">
            <BrandLogo size="xl" className="w-28 sm:w-36" />
          </div>
          <div className="space-y-4 flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40">
              <ShieldCheck className="w-4 h-4" /> AI PK EARN Verified Platform
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Welcome back, <span className="text-[#D4AF37]">{user.name}</span>!
            </h1>
            <p className="text-gray-300 text-sm sm:text-base max-w-2xl">
              Manage your AI service plans, complete verified micro-tasks, and securely grow your daily earnings with JazzCash & Easypaisa support.
            </p>

            <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-3">
              <button
                onClick={() => setCurrentView('plans')}
                className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-6 py-3 rounded-xl shadow-lg transition flex items-center gap-2 text-sm"
              >
                <span>Explore Buy Plans</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentView('tasks')}
                className="bg-white/10 hover:bg-white/25 text-white font-bold px-6 py-3 rounded-xl transition flex items-center gap-2 text-sm border border-[#D4AF37]/40"
              >
                <span>Start Tasks</span>
              </button>
              <PWAInstallButton variant="banner" />
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Wallet Balance */}
        <div 
          onClick={() => setCurrentView('deposit')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Wallet Balance</span>
            <div className="w-10 h-10 rounded-xl bg-[#071A33]/10 text-[#071A33] flex items-center justify-center group-hover:bg-[#071A33] group-hover:text-[#D4AF37] transition">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#071A33]">
            PKR {spendableBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1 text-xs text-emerald-600 font-semibold flex flex-wrap items-center justify-between gap-1">
            <span>Add Funds</span>
            {pendingWithdrawalTotal > 0 ? (
              <span className="text-amber-600">
                Pending Withdraw: PKR {pendingWithdrawalTotal.toLocaleString()}
              </span>
            ) : user.pendingBalance > 0 ? (
              <span className="text-amber-600">
                Pending: PKR {user.pendingBalance.toLocaleString()}
              </span>
            ) : null}
          </div>
        </div>

        {/* Total Earnings */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Earnings</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#071A33]">
            PKR {user.totalEarnings.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-gray-500">
            From verified AI tasks
          </div>
        </div>

        {/* Active Plans */}
        <div 
          onClick={() => setCurrentView('plans')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Active Plans</span>
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center group-hover:bg-[#D4AF37] group-hover:text-[#071A33] transition">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#071A33]">
            {activePlanCount} <span className="text-xs font-normal text-gray-500">Active</span>
          </div>
          <div className="mt-1 text-xs text-[#D4AF37] font-bold">
            {inactivePlanCount > 0 ? `${inactivePlanCount} past/inactive` : 'Multiple supported'}
          </div>
        </div>

        {/* Invite Stats */}
        <div 
          onClick={() => setCurrentView('invite')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Referral Code</span>
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 text-[#071A33] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-lg font-black text-[#071A33] font-mono">
            {user.referralCode || 'PENDING'}
          </div>
          <div className="mt-1 text-xs text-[#071A33]/70 font-semibold">
            {teamMembers.length} My Team member{teamMembers.length === 1 ? '' : 's'}
          </div>
        </div>

      </div>

      {/* Quick Action Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setCurrentView('deposit')}
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:border-[#D4AF37] flex items-center gap-3 transition text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-[#071A33] text-[#D4AF37] flex items-center justify-center group-hover:scale-105 transition">
            <ArrowDownCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="block font-bold text-sm text-[#071A33]">Deposit Funds</span>
            <span className="text-xs text-gray-500">JazzCash / Easypaisa</span>
          </div>
        </button>

        <button
          onClick={() => setCurrentView('withdraw')}
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:border-[#D4AF37] flex items-center gap-3 transition text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center group-hover:scale-105 transition">
            <ArrowUpCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="block font-bold text-sm text-[#071A33]">Withdraw</span>
            <span className="text-xs text-gray-500">Instant payout</span>
          </div>
        </button>

        <button
          onClick={() => setCurrentView('plans')}
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:border-[#D4AF37] flex items-center gap-3 transition text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-[#071A33] flex items-center justify-center group-hover:scale-105 transition overflow-hidden p-0.5 ring-1 ring-[#D4AF37]/50">
            <BrandLogo size="sm" className="w-9 h-9 ring-0 shadow-none" />
          </div>
          <div>
            <span className="block font-bold text-sm text-[#071A33]">Buy Plans</span>
            <span className="text-xs text-gray-500">Unlimited active</span>
          </div>
        </button>

        <button
          onClick={() => setCurrentView('invite')}
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:border-[#D4AF37] flex items-center gap-3 transition text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-[#071A33] text-[#D4AF37] flex items-center justify-center group-hover:scale-105 transition">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="block font-bold text-sm text-[#071A33]">My Team &amp; Invite</span>
            <span className="text-xs text-gray-500">{teamMembers.length} joined • Earn more</span>
          </div>
        </button>
      </div>

      {/* Active Purchased Plans Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#071A33]">Your Active Purchased Plans</h2>
          <button 
            onClick={() => setCurrentView('plans')} 
            className="text-xs font-bold text-[#D4AF37] hover:underline"
          >
            + Buy More Plans
          </button>
        </div>

        {activePurchases.length === 0 ? (
          <div className="bg-white p-8 rounded-3xl text-center border border-gray-100 shadow-sm space-y-3">
            <Package className="w-12 h-12 text-gray-300 mx-auto" />
            <p className="text-gray-600 font-medium">You do not have any active service plans right now.</p>
            <button
              onClick={() => setCurrentView('plans')}
              className="bg-[#071A33] text-[#D4AF37] font-bold px-6 py-2.5 rounded-xl text-sm shadow hover:bg-[#0c284f] transition"
            >
              Browse Available Plans
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activePurchases.map((purchase) => {
              const progressPercent = Math.min(100, Math.round((purchase.tasksCompletedToday / purchase.dailyTasks) * 100));
              return (
                <div key={purchase.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 relative overflow-hidden space-y-4">
                  <div className="absolute top-0 right-0 bg-[#071A33] text-[#D4AF37] text-[10px] font-bold px-3 py-1 rounded-bl-xl">
                    ACTIVE PLAN
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-[#071A33]">{purchase.planName}</h3>
                    <p className="text-xs text-gray-500">Purchased for PKR {purchase.pricePaid.toLocaleString()}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-2 border-y border-gray-100 text-xs">
                    <div>
                      <span className="text-gray-500 block">Daily Earning:</span>
                      <span className="font-black text-[#071A33]">PKR {purchase.dailyEarning} / day</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Tasks Completed Today:</span>
                      <span className="font-black text-emerald-600">{purchase.tasksCompletedToday} / {purchase.dailyTasks}</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-gray-600">
                      <span>Daily Tasks Progress</span>
                      <span>{progressPercent}%</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-[#D4AF37] to-[#B38F27] h-full rounded-full transition-all duration-500" 
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-between items-center">
                    <span className="text-[11px] text-gray-400">
                      Expires: {new Date(purchase.expiryDate).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => setCurrentView('tasks')}
                      className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-4 py-2 rounded-xl text-xs shadow transition flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Do Tasks</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
