import {
  Bookmark,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Mic,
  Moon,
  Settings,
  Smartphone,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useTheme } from '../../contexts/ThemeContext';
import { OnboardingModal } from '../auth/OnboardingModal';
import { BrandLogo } from '../ui/BrandLogo';
import { OfflineBanner } from './OfflineBanner';

const APP_NAV = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/assistant', label: 'Voice Assistant', shortLabel: 'Speak', icon: Mic },
  { to: '/history', label: 'History', shortLabel: 'History', icon: History },
  { to: '/saved', label: 'Saved Offline', shortLabel: 'Saved', icon: Bookmark },
  { to: '/teacher-studio', label: 'Teacher Studio', shortLabel: 'Teacher', icon: GraduationCap },
  { to: '/profile', label: 'Profile & Settings', shortLabel: 'Profile', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isOnline, openInstallModal } = useNetwork();
  const navigate = useNavigate();

  const handleLogout = async () => {
    navigate('/', { replace: true });
    await logout();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060D1F] dark:text-slate-100">
      <OfflineBanner />
      <OnboardingModal />

      <div className="flex min-h-[calc(100vh-1px)] flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-slate-200/80 md:bg-white md:dark:border-slate-800/80 md:dark:bg-[#09132B]">
          <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/80 px-5 dark:border-slate-800/80">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <BrandLogo size="sm" />
              <div>
                <span className="font-extrabold tracking-tight text-slate-900 dark:text-white">
                  SikshaVoice <span className="text-blue-600 dark:text-blue-400">AI</span>
                </span>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {user?.accountRole === 'teacher' ? 'Educator Workspace' : 'Student Workspace'}
                </p>
              </div>
            </Link>
          </div>

          <nav aria-label="Workspace navigation" className="flex-1 space-y-1 p-3">
            {APP_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="space-y-3 border-t border-slate-200/80 p-4 dark:border-slate-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                {isOnline ? (
                  <>
                    <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                    Online
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-amber-500" />
                    Offline Mode
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>

            {user && (
              <div className="rounded-xl bg-slate-100/80 p-3 dark:bg-slate-900/80">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{user.name || 'Learner'}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
              </div>
            )}

            <button
              type="button"
              onClick={openInstallModal}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600/10 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-600/20 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
            >
              <Smartphone className="h-4 w-4" />
              Install App (.apk)
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </aside>

        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 glass-surface px-4 md:hidden dark:border-slate-800/80">
          <Link to="/dashboard" className="flex items-center gap-2">
            <BrandLogo size="sm" />
            <span className="font-extrabold text-slate-900 dark:text-white">SikshaVoice AI</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openInstallModal}
              aria-label="Install Android App"
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-blue-600 px-2.5 text-xs font-bold text-white"
            >
              <Smartphone className="h-3.5 w-3.5" />
              APK
            </button>
            <Link
              to="/profile"
              aria-label="Profile and settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Logout"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-24 md:pb-8">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>

      {/* Android App-like Bottom Navigation */}
      <nav
        aria-label="Mobile app navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 glass-surface safe-bottom-pad md:hidden dark:border-slate-800"
      >
        <div className="grid grid-cols-5 gap-1 px-2 pt-1.5">
          {APP_NAV.slice(0, 5).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
