import { GraduationCap, Mic, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Badge, Card } from '../../components/ui/Card';
import { useAuth } from '../../contexts/AuthContext';
import type { AccountRole } from '../../types';

function GoogleLogoSvg() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function AppleLogoSvg() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

export function AuthPage({ mode = 'login' }: { mode?: 'login' | 'register' }) {
  const { signInWithGoogle, signInWithApple } = useAuth();
  const navigate = useNavigate();

  const [accountRole, setAccountRole] = useState<AccountRole>('student');
  const [busyProvider, setBusyProvider] = useState<'google' | 'apple' | null>(null);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setBusyProvider('google');
    setError('');
    try {
      const user = await signInWithGoogle(accountRole);
      if (user) navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusyProvider(null);
    }
  };

  const handleApple = async () => {
    setBusyProvider('apple');
    setError('');
    try {
      const user = await signInWithApple(accountRole);
      if (user) navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Apple sign-in failed.');
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
        <Card className="p-6 sm:p-8">
          <div className="text-center">
            <BrandLogo size="lg" className="mx-auto" />
            <div className="mt-4 flex justify-center">
              <Badge tone="blue">Firebase Authentication</Badge>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
              {mode === 'register' ? 'Start learning with SikshaVoice AI' : 'Sign in to SikshaVoice AI'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              One-tap access using your Google or Apple account. No passwords to remember.
            </p>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                I am joining as a
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => setAccountRole('student')}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition-colors ${
                    accountRole === 'student'
                      ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                  Student
                </button>
                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => setAccountRole('teacher')}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition-colors ${
                    accountRole === 'teacher'
                      ? 'border-violet-600 bg-violet-50 text-violet-800 dark:border-violet-500 dark:bg-violet-950/60 dark:text-violet-200'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <GraduationCap className="h-4 w-4" />
                  Teacher
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={busyProvider !== null}
                onClick={() => void handleGoogle()}
                className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-sm transition-all hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
              >
                <GoogleLogoSvg />
                {busyProvider === 'google' ? 'Connecting to Google...' : 'Sign in with Google'}
              </button>

              <button
                type="button"
                disabled={busyProvider !== null}
                onClick={() => void handleApple()}
                className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-2xl border border-slate-900 bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-slate-900 disabled:opacity-60 dark:border-white/20 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                <AppleLogoSvg />
                {busyProvider === 'apple' ? 'Connecting to Apple...' : 'Sign in with Apple'}
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Secured by Firebase Authentication · Google & Apple Sign-In only</span>
            </div>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
