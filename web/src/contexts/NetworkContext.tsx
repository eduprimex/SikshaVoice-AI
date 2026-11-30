import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { apiFetch } from '../lib/api';
import type { HealthStatus } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface ApkMetadata {
  filename: string;
  sizeBytes: number;
  version: string;
  builtAt: string;
}

interface NetworkContextValue {
  isOnline: boolean;
  health: HealthStatus | null;
  refreshHealth: () => Promise<void>;
  canInstallPwa: boolean;
  isStandalone: boolean;
  promptInstallPwa: () => Promise<boolean>;
  installModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  apkInfo: ApkMetadata | null;
  offlineReady: boolean;
  needRefresh: boolean;
  updateServiceWorker: () => void;
  dismissPwaToast: () => void;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [apkInfo, setApkInfo] = useState<ApkMetadata | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone) ||
      Boolean(cap?.isNativePlatform?.())
    );
  });

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const refreshHealth = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const status = await apiFetch<HealthStatus>('/api/health');
      setHealth(status);
    } catch {
      // Backend might be restarting or offline
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void refreshHealth();
    };
    const handleOffline = () => setIsOnline(false);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    void refreshHealth();

    fetch('/downloads/apk-info.json')
      .then((res) => (res.ok ? (res.json() as Promise<ApkMetadata>) : null))
      .then((meta) => {
        if (meta && meta.filename) setApkInfo(meta);
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [refreshHealth]);

  const promptInstallPwa = useCallback(async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      return true;
    }
    return false;
  }, [installPrompt]);

  const dismissPwaToast = useCallback(() => {
    setOfflineReady(false);
    setNeedRefresh(false);
  }, [setOfflineReady, setNeedRefresh]);

  return (
    <NetworkContext.Provider
      value={{
        isOnline,
        health,
        refreshHealth,
        canInstallPwa: Boolean(installPrompt) && !isStandalone,
        isStandalone,
        promptInstallPwa,
        installModalOpen,
        openInstallModal: () => setInstallModalOpen(true),
        closeInstallModal: () => setInstallModalOpen(false),
        apkInfo,
        offlineReady,
        needRefresh,
        updateServiceWorker: () => void updateServiceWorker(true),
        dismissPwaToast,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used inside NetworkProvider');
  return ctx;
}
