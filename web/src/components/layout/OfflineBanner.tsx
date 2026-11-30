import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNetwork } from '../../contexts/NetworkContext';

export function OfflineBanner() {
  const {
    isOnline,
    isStandalone,
    openInstallModal,
    offlineReady,
    needRefresh,
    updateServiceWorker,
    dismissPwaToast,
  } = useNetwork();
  const [installDismissed, setInstallDismissed] = useState(false);

  const showInstallBanner = !isStandalone && !installDismissed;

  return (
    <div className="space-y-2">
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-amber-300/60 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/60 dark:text-amber-100"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>You are offline.</strong> Cloud Gemini AI conversations require internet, but your{' '}
                <Link to="/saved" className="underline font-semibold">
                  Saved Explanations
                </Link>{' '}
                remain available offline with device voice playback.
              </span>
            </div>
          </div>
        </div>
      )}

      {(needRefresh || offlineReady || showInstallBanner) && (
        <div className="border-b border-blue-200/70 bg-blue-50/90 px-4 py-2 text-xs sm:text-sm text-slate-800 dark:border-blue-900/60 dark:bg-[#0C1A3A] dark:text-slate-200">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {needRefresh ? (
                <span>A newer version of SikshaVoice AI is ready.</span>
              ) : offlineReady ? (
                <span>App shell cached — SikshaVoice AI is ready for offline study notes.</span>
              ) : (
                <span>
                  Install SikshaVoice AI on your phone — download the <strong>Android .apk</strong> or install the instant Web App.
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {needRefresh && (
                <button
                  type="button"
                  onClick={updateServiceWorker}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Update Now
                </button>
              )}
              {showInstallBanner && (
                <button
                  type="button"
                  onClick={openInstallModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Install App
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  dismissPwaToast();
                  setInstallDismissed(true);
                }}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
