import React from 'react';
import { Menu, Shield, LogOut, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
  onExitAdmin: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onOpenMobileMenu,
  onExitAdmin,
}) => {
  const { user, settings, logout, notification } = useApp();
  const displayName = settings.siteName?.trim() || 'AI.PK.DESIGN';

  return (
    <header className="sticky top-0 z-40 bg-[#071A33] text-white shadow-md border-b border-[#D4AF37]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#D4AF37]"
            aria-label="Open admin navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#B38F27] flex items-center justify-center font-black text-[#071A33] text-base shadow-lg ring-2 ring-[#D4AF37]/50 flex-shrink-0">
            AI
          </div>
          <div className="min-w-0">
            <span className="text-base sm:text-lg font-black tracking-wider text-white block truncate">
              {displayName}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-[#D4AF37] uppercase tracking-widest font-bold">
              <Shield className="w-3 h-3" /> Protected Admin Console (/admin)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <span className="hidden lg:inline-block text-xs text-gray-300 truncate max-w-[200px]">
            {user.email}
          </span>

          <button
            type="button"
            onClick={onExitAdmin}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 text-[#D4AF37] border border-[#D4AF37]/40 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>User Site</span>
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-900/40 hover:bg-rose-800/60 text-rose-200 border border-rose-500/30 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {notification && (
        <div
          className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium border flex items-center gap-3 max-w-sm ${
            notification.type === 'success'
              ? 'bg-emerald-900 text-emerald-100 border-emerald-500'
              : notification.type === 'error'
              ? 'bg-rose-900 text-rose-100 border-rose-500'
              : 'bg-[#071A33] text-[#D4AF37] border-[#D4AF37]'
          }`}
        >
          <span>{notification.message}</span>
        </div>
      )}
    </header>
  );
};
