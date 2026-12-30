import React from 'react';
import { useApp } from '../context/AppContext';
import { Wallet, Shield, User as UserIcon } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

export const Navbar: React.FC = () => {
  const {
    spendableBalance,
    pendingWithdrawalTotal,
    isAdmin,
    isAdminMode,
    setIsAdminMode,
    setCurrentView,
    notification,
  } = useApp();

  return (
    <header className="sticky top-0 z-40 bg-[#071A33] text-white shadow-md border-b border-[#D4AF37]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo */}
        <div 
          className="flex items-center gap-2.5 cursor-pointer min-w-0"
          onClick={() => { setIsAdminMode(false); setCurrentView('home'); }}
        >
          <BrandLogo size="sm" />
          <div className="min-w-0">
            <span className="text-base sm:text-xl font-black tracking-wider text-white block truncate">
              AI PK <span className="text-[#D4AF37]">EARN</span>
            </span>
            <span className="hidden sm:block text-[10px] text-gray-300 uppercase tracking-widest font-semibold">
              {isAdminMode ? 'Admin Portal' : 'Earning Platform'}
            </span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <PWAInstallButton variant="compact" />
          
          {/* Wallet Balance Pill */}
          <div 
            onClick={() => { setIsAdminMode(false); setCurrentView('deposit'); }}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-full border border-[#D4AF37]/40 cursor-pointer transition"
            title="Click to Deposit Funds"
          >
            <Wallet className="w-4 h-4 text-[#D4AF37]" />
            <div
              className="text-xs sm:text-sm font-bold text-[#D4AF37]"
              title={
                pendingWithdrawalTotal > 0
                  ? `PKR ${pendingWithdrawalTotal.toLocaleString()} held for pending withdrawal(s)`
                  : 'Available balance'
              }
            >
              PKR {spendableBalance.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
            </div>
            <span className="hidden sm:inline-block text-[10px] bg-[#D4AF37] text-[#071A33] font-extrabold px-1.5 py-0.5 rounded">
              +ADD
            </span>
          </div>

          {/* Admin Portal Link (visible only to verified /admins/{uid} accounts) */}
          {isAdmin && (
            <button
              onClick={() => {
                window.history.pushState({}, '', '/admin');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow bg-white/10 hover:bg-white/20 text-[#D4AF37] border border-[#D4AF37]/50"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </button>
          )}

          {/* Profile Button */}
          <button 
            onClick={() => { setIsAdminMode(false); setCurrentView('profile'); }}
            className="w-9 h-9 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#071A33] transition"
            title="User Profile"
          >
            <UserIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Toast Notification Banner */}
      {notification && (
        <div className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium border flex items-center gap-3 animate-bounce ${
          notification.type === 'success' ? 'bg-emerald-900 text-emerald-100 border-emerald-500' :
          notification.type === 'error' ? 'bg-rose-900 text-rose-100 border-rose-500' :
          'bg-[#071A33] text-[#D4AF37] border-[#D4AF37]'
        }`}>
          <span>{notification.message}</span>
        </div>
      )}
    </header>
  );
};
