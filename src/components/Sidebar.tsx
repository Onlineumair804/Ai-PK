import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Home, Package, CheckSquare, Users, User, 
  ArrowDownCircle, ArrowUpCircle, HelpCircle, Shield 
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

export const Sidebar: React.FC = () => {
  const { currentView, setCurrentView, isAdminMode, user } = useApp();

  if (isAdminMode) return null;

  const menuItems = [
    { id: 'home', label: 'Dashboard Home', icon: Home },
    { id: 'plans', label: 'Buy Plans', icon: Package },
    { id: 'tasks', label: 'Earning Tasks', icon: CheckSquare },
    { id: 'invite', label: 'Invite & Referrals', icon: Users },
    { id: 'deposit', label: 'Deposit Funds', icon: ArrowDownCircle },
    { id: 'withdraw', label: 'Withdraw Funds', icon: ArrowUpCircle },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'help', label: 'Support & Help', icon: HelpCircle },
  ];

  return (
    <aside aria-label="Sidebar Navigation" className="hidden md:block w-64 bg-[#071A33] text-white border-r border-[#D4AF37]/20 min-h-[calc(100vh-4rem)] p-4 flex-shrink-0">
      <div className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition ${
                isActive 
                  ? 'bg-gradient-to-r from-[#D4AF37] to-[#B38F27] text-[#071A33] font-bold shadow-lg' 
                  : 'text-gray-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#071A33]' : 'text-[#D4AF37]'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* User Plan Summary Widget in Sidebar */}
      <div className="mt-8 p-4 rounded-2xl bg-white/5 border border-[#D4AF37]/30 text-xs space-y-3">
        <div className="flex items-center gap-2.5 text-[#D4AF37] font-bold">
          <BrandLogo size="sm" />
          <div className="min-w-0 flex-1">
            <span className="block truncate">AI PK EARN</span>
            <span className="text-[10px] text-emerald-400 font-semibold">Active & Secure</span>
          </div>
          <Shield className="w-4 h-4 flex-shrink-0" />
        </div>
        <p className="text-gray-300">Verified digital service access & secure Pakistan transactions.</p>
        <PWAInstallButton variant="sidebar" />
      </div>
    </aside>
  );
};
