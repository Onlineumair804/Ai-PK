import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, CheckSquare, Users, HelpCircle, User, Package } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { currentView, setCurrentView, isAdminMode, setIsAdminMode } = useApp();

  if (isAdminMode) return null;

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'plans', label: 'Buy Plans', icon: Package },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'invite', label: 'My Team', icon: Users },
    { id: 'help', label: 'Help', icon: HelpCircle },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav aria-label="Mobile Navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#071A33] border-t border-[#D4AF37]/30 shadow-2xl py-1.5 px-2 flex justify-around items-center">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => { setIsAdminMode(false); setCurrentView(item.id); }}
            className={`flex flex-col items-center py-1 px-2 rounded-xl transition ${
              isActive ? 'text-[#D4AF37] font-bold' : 'text-gray-300 hover:text-white'
            }`}
          >
            <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-[#D4AF37] scale-110' : 'text-gray-300'}`} />
            <span className="text-[10px] tracking-tight">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
