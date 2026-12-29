import React, { useState } from 'react';
import { Download, Smartphone, Share, MoreVertical, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { APP_LOGO_SRC } from './BrandLogo';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'banner' | 'sidebar' | 'card' | 'auth';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'banner',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        await install();
      } finally {
        setInstalling(false);
      }
      return;
    }
    setShowGuide(true);
  };

  const renderTrigger = () => {
    if (variant === 'compact') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          title="Install AI PK EARN App"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold bg-gradient-to-r from-[#D4AF37] to-[#B38F27] text-[#071A33] hover:brightness-105 shadow transition cursor-pointer disabled:opacity-60 ${className}`}
        >
          <Download className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="hidden xs:inline sm:inline">{installing ? 'Installing...' : 'Install'}</span>
        </button>
      );
    }

    if (variant === 'sidebar') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B38F27] text-[#071A33] font-extrabold text-xs shadow-lg hover:brightness-105 transition cursor-pointer disabled:opacity-60 ${className}`}
        >
          <Download className="w-4 h-4" />
          <span>{installing ? 'Installing...' : 'Install Android App'}</span>
        </button>
      );
    }

    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          className={`w-full bg-gradient-to-r from-[#071A33] to-[#0c284f] hover:from-[#0c284f] hover:to-[#123668] text-white p-5 rounded-2xl shadow-md border border-[#D4AF37]/40 flex items-center justify-between gap-4 transition text-left cursor-pointer disabled:opacity-60 ${className}`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-[#D4AF37]/50 p-1 flex items-center justify-center flex-shrink-0">
              <img src={APP_LOGO_SRC} alt="AI PK EARN" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="block font-black text-sm sm:text-base text-[#D4AF37]">
                {installing ? 'Starting Install...' : 'Install AI PK EARN App'}
              </span>
              <span className="block text-xs text-gray-200 mt-0.5">
                Add to your Android home screen for fast one-tap access
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 bg-[#D4AF37] text-[#071A33] font-black text-xs px-3.5 py-2 rounded-xl shadow flex-shrink-0">
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Install App</span>
          </div>
        </button>
      );
    }

    if (variant === 'auth') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#071A33]/5 hover:bg-[#071A33]/10 text-[#071A33] border border-[#D4AF37]/60 text-xs font-extrabold transition cursor-pointer disabled:opacity-60 ${className}`}
        >
          <Smartphone className="w-4 h-4 text-[#B38F27]" />
          <span>{installing ? 'Installing App...' : 'Install AI PK EARN App on Android'}</span>
          <Download className="w-3.5 h-3.5 text-[#B38F27]" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installing}
        className={`bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold px-5 py-3 rounded-xl shadow-lg transition flex items-center gap-2 text-sm border border-emerald-300/40 cursor-pointer disabled:opacity-60 ${className}`}
      >
        <Download className="w-4 h-4" />
        <span>{installing ? 'Installing...' : 'Install App'}</span>
      </button>
    );
  };

  return (
    <>
      {renderTrigger()}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#071A33] text-white border border-[#D4AF37]/40 shadow-2xl p-6 space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 transition"
              aria-label="Close install instructions"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center space-y-3">
              <img
                src={APP_LOGO_SRC}
                alt="AI PK EARN Logo"
                className="w-24 h-auto object-contain drop-shadow-[0_6px_16px_rgba(212,175,55,0.35)]"
              />
              <div>
                <h3 className="text-lg font-black text-[#D4AF37]">
                  Install AI PK EARN App
                </h3>
                <p className="text-xs text-gray-300 mt-1">
                  {isIOS
                    ? 'Follow these steps on iPhone / iPad Safari:'
                    : isAndroid
                    ? 'Follow these quick steps in Chrome on Android:'
                    : 'Install directly from your browser menu:'}
                </p>
              </div>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-gray-100 bg-white/5 border border-white/10 rounded-2xl p-4">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#071A33] font-black flex items-center justify-center flex-shrink-0 text-[11px]">
                    1
                  </span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1 text-[#D4AF37]"><Share className="w-3.5 h-3.5" /> Share</strong> button at the bottom of Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#071A33] font-black flex items-center justify-center flex-shrink-0 text-[11px]">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="text-[#D4AF37]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#071A33] font-black flex items-center justify-center flex-shrink-0 text-[11px]">
                    3
                  </span>
                  <span>
                    Tap <strong className="text-[#D4AF37]">Add</strong> — the app icon will appear on your home screen.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-gray-100 bg-white/5 border border-white/10 rounded-2xl p-4">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#071A33] font-black flex items-center justify-center flex-shrink-0 text-[11px]">
                    1
                  </span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-0.5 text-[#D4AF37]"><MoreVertical className="w-3.5 h-3.5" /> 3 dots</strong> menu at the top right of Chrome.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#071A33] font-black flex items-center justify-center flex-shrink-0 text-[11px]">
                    2
                  </span>
                  <span>
                    Select <strong className="text-[#D4AF37]">Install app</strong> or <strong className="text-[#D4AF37]">Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#071A33] font-black flex items-center justify-center flex-shrink-0 text-[11px]">
                    3
                  </span>
                  <span>
                    Confirm <strong className="text-[#D4AF37]">Install</strong> — AI PK EARN opens fullscreen with your custom logo!
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#c29d2f] text-[#071A33] font-black text-xs transition flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Got It</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
