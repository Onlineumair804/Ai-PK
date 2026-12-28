import React from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  PackagePlus,
  CheckSquare,
  ArrowDownToLine,
  ArrowUpFromLine,
  Users,
  Share2,
  Settings,
  ClipboardList,
  LogOut,
  X,
} from 'lucide-react';

interface AdminSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onExitAdmin: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  mobileOpen = false,
  onCloseMobile,
  onExitAdmin,
}) => {
  const { currentView, setCurrentView, isAdmin } = useApp();

  if (!isAdmin) return null;

  const adminMenuItems = [
    { id: 'admin_dashboard', label: 'Dashboard Stats', icon: LayoutDashboard },
    { id: 'admin_users', label: 'User Management', icon: Users },
    { id: 'admin_plans', label: 'Buy Plan Manager', icon: PackagePlus },
    { id: 'admin_tasks', label: 'Task Management', icon: CheckSquare },
    { id: 'admin_deposits', label: 'Deposit Requests', icon: ArrowDownToLine },
    { id: 'admin_withdrawals', label: 'Withdraw Requests', icon: ArrowUpFromLine },
    { id: 'admin_referrals', label: 'Referral Settings', icon: Share2 },
    { id: 'admin_settings', label: 'Website Settings', icon: Settings },
    { id: 'admin_audit', label: 'Audit Logs', icon: ClipboardList },
  ];

  const handleSelect = (viewId: string) => {
    setCurrentView(viewId);
    onCloseMobile?.();
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#071A33] text-white p-4 border-r border-[#D4AF37]/30">
      <div className="mb-4 px-3 py-2 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37] text-xs font-bold text-[#D4AF37] flex items-center justify-between">
        <span>ADMIN CONTROL</span>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden text-gray-300 hover:text-white"
              aria-label="Close admin menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1 flex-1 overflow-y-auto">
        {adminMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium text-sm transition ${
                isActive
                  ? 'bg-[#D4AF37] text-[#071A33] font-bold shadow-lg'
                  : 'text-gray-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 ${
                  isActive ? 'text-[#071A33]' : 'text-[#D4AF37]'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 pt-4 border-t border-white/10">
        <button
          type="button"
          onClick={onExitAdmin}
          className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-[#D4AF37] font-bold py-2.5 rounded-xl text-xs transition border border-[#D4AF37]/40"
        >
          <LogOut className="w-4 h-4" />
          <span>Back to User Site</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Tablet Persistent Sidebar */}
      <aside
        aria-label="Admin Navigation"
        className="hidden md:block w-64 min-h-[calc(100vh-4rem)] flex-shrink-0"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
