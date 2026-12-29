/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, ArrowLeft, LogOut, Wrench } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { AdminHeader } from './components/AdminHeader';
import { AdminSidebar } from './components/AdminSidebar';
import { BottomNav } from './components/BottomNav';
import { AuthView } from './components/AuthView';

// User Pages
import { Home } from './pages/Home';
import { BuyPlans } from './pages/BuyPlans';
import { Tasks } from './pages/Tasks';
import { Invite } from './pages/Invite';
import { Profile } from './pages/Profile';
import { Deposit } from './pages/Deposit';
import { Withdraw } from './pages/Withdraw';
import { Help } from './pages/Help';

// Admin Pages
import { AdminDashboard } from './pages/Admin/AdminDashboard';
import { AdminPlans } from './pages/Admin/AdminPlans';
import { AdminTasks } from './pages/Admin/AdminTasks';
import { AdminDeposits } from './pages/Admin/AdminDeposits';
import { AdminWithdrawals } from './pages/Admin/AdminWithdrawals';
import { AdminUsers } from './pages/Admin/AdminUsers';
import { AdminReferrals } from './pages/Admin/AdminReferrals';
import { AdminSettings } from './pages/Admin/AdminSettings';
import { AdminAuditLogs } from './pages/Admin/AdminAuditLogs';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function navigateToPath(path: string) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
}

const AppContent: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    isAdmin,
    isAuthenticated,
    authLoading,
    settings,
    user,
    logout,
    setIsAdminMode,
    activateAdminSessionIfVerified,
  } = useApp();

  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const onAdminRoute = isAdminPath(pathname);

  // Sync admin mode strictly with route + verified admin status
  useEffect(() => {
    if (onAdminRoute && isAdmin) {
      setIsAdminMode(true);
      if (!currentView.startsWith('admin_')) {
        setCurrentView('admin_dashboard');
      }
    } else if (!onAdminRoute) {
      setIsAdminMode(false);
      if (currentView.startsWith('admin_')) {
        setCurrentView('home');
      }
    }
  }, [onAdminRoute, isAdmin, currentView, setCurrentView, setIsAdminMode]);

  const handleExitAdmin = useCallback(() => {
    setIsAdminMode(false);
    setAdminDrawerOpen(false);
    setCurrentView('home');
    navigateToPath('/');
  }, [setCurrentView, setIsAdminMode]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#071A33] text-white flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-[#B38F27] flex items-center justify-center font-black text-[#071A33] text-xl shadow-lg">
          AI
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-200 font-medium">
          <span className="w-4 h-4 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
          <span>Checking authentication...</span>
        </div>
      </div>
    );
  }

  // Protected /admin route — completely isolated from the normal user dashboard
  if (onAdminRoute) {
    if (!isAuthenticated) {
      return (
        <AuthView
          adminOnly
          onAdminAuthenticated={() => {
            void activateAdminSessionIfVerified().then((verified) => {
              if (verified) {
                navigateToPath('/admin');
              }
            });
          }}
          onBackToSite={() => navigateToPath('/')}
        />
      );
    }

    if (!isAdmin) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 p-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-[#071A33]">Admin Access Denied</h1>
              <p className="text-xs text-gray-600 leading-relaxed">
                Your account (<strong>{user.email}</strong>) is not authorized in Firebase Realtime Database at{' '}
                <code className="bg-gray-100 px-1.5 py-0.5 rounded font-mono break-all">/admins/{user.id}</code>{' '}
                with boolean value <code>true</code> (not string <code>&quot;true&quot;</code>).
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <button
                type="button"
                onClick={handleExitAdmin}
                className="bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold px-5 py-2.5 rounded-xl text-xs transition inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back to User Site
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold px-5 py-2.5 rounded-xl text-xs transition inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      );
    }

    const renderAdminView = () => {
      switch (currentView) {
        case 'admin_users': return <AdminUsers />;
        case 'admin_plans': return <AdminPlans />;
        case 'admin_tasks': return <AdminTasks />;
        case 'admin_deposits': return <AdminDeposits />;
        case 'admin_withdrawals': return <AdminWithdrawals />;
        case 'admin_referrals': return <AdminReferrals />;
        case 'admin_settings': return <AdminSettings />;
        case 'admin_audit': return <AdminAuditLogs />;
        case 'admin_dashboard':
        default:
          return <AdminDashboard />;
      }
    };

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900 selection:bg-[#D4AF37] selection:text-[#071A33]">
        <AdminHeader
          onOpenMobileMenu={() => setAdminDrawerOpen(true)}
          onExitAdmin={handleExitAdmin}
        />

        <div className="flex-1 flex max-w-7xl mx-auto w-full">
          <AdminSidebar
            mobileOpen={adminDrawerOpen}
            onCloseMobile={() => setAdminDrawerOpen(false)}
            onExitAdmin={handleExitAdmin}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
            {renderAdminView()}
          </main>
        </div>
      </div>
    );
  }

  // Standard User Site
  if (!isAuthenticated) {
    return (
      <AuthView
        onAdminAuthenticated={() => {
          void activateAdminSessionIfVerified().then((verified) => {
            if (verified) {
              navigateToPath('/admin');
            }
          });
        }}
      />
    );
  }

  if (settings.maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#071A33] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white/10 border border-[#D4AF37]/40 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black">Scheduled Maintenance</h1>
          <p className="text-sm text-gray-300">
            {settings.siteName || 'AI PK EARN'} is temporarily undergoing maintenance. Please check back shortly.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-bold px-6 py-2.5 rounded-xl text-xs"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const renderUserView = () => {
    switch (currentView) {
      case 'plans': return <BuyPlans />;
      case 'tasks': return <Tasks />;
      case 'invite': return <Invite />;
      case 'profile': return <Profile />;
      case 'deposit': return <Deposit />;
      case 'withdraw': return <Withdraw />;
      case 'help': return <Help />;
      case 'home':
      default:
        return <Home />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900 selection:bg-[#D4AF37] selection:text-[#071A33]">
      <Navbar />

      <div className="flex-1 flex max-w-7xl mx-auto w-full">
        <Sidebar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 mb-16 md:mb-0 overflow-x-hidden">
          {renderUserView()}
        </main>
      </div>

      <BottomNav />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
