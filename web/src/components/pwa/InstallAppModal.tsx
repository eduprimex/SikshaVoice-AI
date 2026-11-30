import { CheckCircle2, Download, Globe, Smartphone, X } from 'lucide-react';
import { useNetwork } from '../../contexts/NetworkContext';
import { BrandLogo } from '../ui/BrandLogo';
import { Badge } from '../ui/Card';
import { Button } from '../ui/Button';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function InstallAppModal() {
  const {
    installModalOpen,
    closeInstallModal,
    canInstallPwa,
    promptInstallPwa,
    apkInfo,
  } = useNetwork();

  if (!installModalOpen) return null;

  const apkFilename = apkInfo?.filename || 'SikshaVoice-AI.apk';
  const apkUrl = `/downloads/${apkFilename}`;
  const sizeLabel = apkInfo?.sizeBytes ? ` (${formatBytes(apkInfo.sizeBytes)})` : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-app-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7 dark:border-slate-800 dark:bg-[#0B1530]">
        <button
          type="button"
          onClick={closeInstallModal}
          aria-label="Close install dialog"
          className="absolute right-4 top-4 rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <Badge tone="blue">Install SikshaVoice AI</Badge>
            <h2
              id="install-app-modal-title"
              className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white"
            >
              Get SikshaVoice on your device
            </h2>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {/* Option 1: Direct Android APK Download */}
          <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/90 to-violet-50/70 p-4 sm:p-5 dark:border-blue-800/70 dark:from-blue-950/60 dark:to-violet-950/40">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Download Android App (.apk)
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Install the standalone Android package{sizeLabel} with microphone support and app launcher icon.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <a
                href={apkUrl}
                download={apkFilename}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-blue-600/25 transition-colors hover:bg-blue-700"
              >
                <Download className="h-4 w-4" />
                Download Android App (.apk){sizeLabel}
              </a>
            </div>

            <ol className="mt-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>1. Tap Download above to save <strong>{apkFilename}</strong> on your phone.</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>2. Open the downloaded file &amp; allow “Install unknown apps” if prompted.</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>3. Tap <strong>Install</strong> and grant microphone permission when speaking.</span>
              </li>
            </ol>
          </div>

          {/* Option 2: Instant Browser PWA */}
          <div className="rounded-2xl border border-slate-200 p-4 sm:p-5 dark:border-slate-800">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Globe className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Instant Web App (PWA)
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  Lightweight home-screen install directly from Chrome, Edge, or Safari with offline notes cache.
                </p>
              </div>
            </div>

            <div className="mt-3">
              {canInstallPwa ? (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    void promptInstallPwa().then((ok) => {
                      if (ok) closeInstallModal();
                    });
                  }}
                >
                  <Download className="h-4 w-4" />
                  Install Instant Web App Now
                </Button>
              ) : (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  In Chrome or Edge on Android/Desktop, open the browser menu (⋮) and tap <strong>Add to Home screen</strong> or <strong>Install SikshaVoice AI</strong>.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
