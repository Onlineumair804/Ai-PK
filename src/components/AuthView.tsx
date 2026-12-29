import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  User as UserIcon,
  Phone,
  Users,
  Shield,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  isFirebaseConfigured,
  missingFirebaseEnvVars,
  invalidFirebaseEnvVars,
} from '../lib/firebase';
import {
  registerUser,
  loginUser,
  loginAdmin,
  getAuthErrorMessage,
} from '../services/authService';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

type AuthMode = 'login' | 'register' | 'admin';

interface AuthViewProps {
  adminOnly?: boolean;
  onAdminAuthenticated?: () => void;
  onBackToSite?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  adminOnly = false,
  onAdminAuthenticated,
  onBackToSite,
}) => {
  const readInitialRefCode = (): string => {
    if (adminOnly || typeof window === 'undefined') return '';
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('ref') || '';
      const cleaned = fromUrl.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleaned.length >= 4 && cleaned.length <= 32) {
        window.sessionStorage.setItem('aipk_ref_code', cleaned);
        return cleaned;
      }
      const saved = window.sessionStorage.getItem('aipk_ref_code') || '';
      return saved.trim().toUpperCase();
    } catch {
      return '';
    }
  };

  const [initialRefCode] = useState<string>(readInitialRefCode);
  const [mode, setMode] = useState<AuthMode>(
    adminOnly ? 'admin' : initialRefCode ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referredBy, setReferredBy] = useState(initialRefCode);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const { authError, setAuthError } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (adminOnly || !initialRefCode) return;
    setReferredBy((prev) => prev || initialRefCode);
  }, [adminOnly, initialRefCode]);

  const resetFeedback = () => {
    setError(null);
    setAuthError(null);
    setSuccessMessage(null);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    resetFeedback();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    if (!isFirebaseConfigured) {
      setError('Firebase environment variables are not configured yet.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setIsSubmitting(false);
          return;
        }
        await registerUser({
          name,
          email,
          phone,
          password,
          referredBy: referredBy.trim().toUpperCase() || undefined,
        });
        try {
          window.sessionStorage.removeItem('aipk_ref_code');
        } catch {
          // Ignore storage errors
        }
        setSuccessMessage('Account created successfully. Redirecting to your dashboard...');
      } else if (mode === 'admin') {
        await loginAdmin(email, password);
        setSuccessMessage('Administrator verified. Opening Admin Portal...');
        onAdminAuthenticated?.();
      } else {
        await loginUser(email, password);
      }
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      setError(msg);
      if (mode === 'admin') {
        setAuthError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Brand Bar matching existing Navbar */}
      <header className="bg-[#071A33] text-white shadow-md border-b border-[#D4AF37]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <span className="text-xl font-black tracking-wider text-white">
                AI PK <span className="text-[#D4AF37]">EARN</span>
              </span>
              <span className="block text-[10px] text-gray-300 uppercase tracking-widest font-semibold">
                {mode === 'admin' ? 'Admin Portal' : 'Earning Platform'}
              </span>
            </div>
          </div>

          {adminOnly && onBackToSite && (
            <button
              type="button"
              onClick={onBackToSite}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow bg-white/10 hover:bg-white/20 text-[#D4AF37] border border-[#D4AF37]/50"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>User Site</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-5">
          {/* Brand Card Header */}
          <div className="bg-gradient-to-r from-[#071A33] to-[#0c284f] rounded-3xl p-6 text-white shadow-xl border border-[#D4AF37]/30 text-center space-y-3">
            <BrandLogo size="xl" />
            <div className="inline-flex items-center gap-1.5 bg-[#D4AF37]/20 text-[#D4AF37] px-3 py-1 rounded-full text-xs font-bold border border-[#D4AF37]/40">
              {mode === 'admin' ? (
                <>
                  <Shield className="w-3.5 h-3.5" /> Restricted Administrator Access
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> AI PK EARN Account Access
                </>
              )}
            </div>
            <h1 className="text-2xl font-black tracking-tight">
              {mode === 'login' && 'Sign In to Your Account'}
              {mode === 'register' && 'Create Your AI PK EARN Account'}
              {mode === 'admin' && 'Administrator Sign In'}
            </h1>
            <p className="text-gray-300 text-xs">
              {mode === 'login' && 'Access your dashboard using your registered email and password.'}
              {mode === 'register' && 'Register with email and password. New accounts start as standard users.'}
              {mode === 'admin' && 'Only pre-authorized administrator accounts can access the Admin Panel.'}
            </p>
          </div>

          {/* Missing / Invalid Env Configuration Notice */}
          {!isFirebaseConfigured && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>Firebase Configuration Required</span>
              </div>
              {missingFirebaseEnvVars.length > 0 && (
                <>
                  <p>
                    Missing or placeholder environment variables (copy from Firebase Console &rarr; Project Settings &rarr; Your Apps &rarr; Web App):
                  </p>
                  <ul className="list-disc pl-5 font-mono text-[11px] space-y-0.5 text-amber-800">
                    {missingFirebaseEnvVars.map((envName) => (
                      <li key={envName}>{envName}</li>
                    ))}
                  </ul>
                </>
              )}
              {invalidFirebaseEnvVars.length > 0 && (
                <>
                  <p className="pt-1 font-semibold">Invalid configuration format:</p>
                  <ul className="list-disc pl-5 text-[11px] space-y-1 text-amber-800">
                    {invalidFirebaseEnvVars.map((item) => (
                      <li key={item.key}>
                        <span className="font-mono font-bold">{item.key}</span>: {item.reason}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          {/* Main Form Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-gray-100 space-y-5">
            {mode !== 'admin' && (
              <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    mode === 'login'
                      ? 'bg-[#071A33] text-[#D4AF37] shadow'
                      : 'text-gray-600 hover:text-[#071A33]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    mode === 'register'
                      ? 'bg-[#071A33] text-[#D4AF37] shadow'
                      : 'text-gray-600 hover:text-[#071A33]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {(error || authError) && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span>{error || authError}</span>
              </div>
            )}

            {successMessage && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Full Name</label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        minLength={2}
                        maxLength={100}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Phone Number</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 03001234567"
                        minLength={7}
                        maxLength={20}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    minLength={6}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">Confirm Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        minLength={6}
                        autoComplete="new-password"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">
                      Referral Code <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={referredBy}
                        onChange={(e) => setReferredBy(e.target.value)}
                        placeholder="e.g. AIPK123456"
                        maxLength={32}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-mono uppercase text-[#071A33] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !isFirebaseConfigured}
                className="w-full bg-[#071A33] hover:bg-[#0c284f] text-[#D4AF37] font-bold py-3 rounded-xl text-sm shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
                    <span>Please wait...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'login' && 'Sign In'}
                      {mode === 'register' && 'Create Account'}
                      {mode === 'admin' && 'Sign In as Admin'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {!adminOnly && (
              <div className="pt-2 border-t border-gray-100">
                <PWAInstallButton variant="auth" />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
