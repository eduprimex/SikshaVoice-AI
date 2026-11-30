import {
  getRedirectResult,
  onIdTokenChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiClientError, apiFetch, registerAuthTokenGetter, setStoredToken } from '../lib/api';
import { createAppleProvider, createGoogleProvider, firebaseAuth } from '../lib/firebase';
import { cacheUserProfile, getCachedUserProfile } from '../lib/offlineCache';
import type { AccountRole, UserProfile } from '../types';

const PENDING_ROLE_KEY = 'sikshavoice_pending_role';

interface AuthContextValue {
  user: UserProfile | null;
  authProvider: 'google.com' | 'apple.com' | null;
  loading: boolean;
  signInWithGoogle: (accountRole?: AccountRole) => Promise<UserProfile | null>;
  signInWithApple: (accountRole?: AccountRole) => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        | 'name'
        | 'preferredLanguage'
        | 'learningLevel'
        | 'educationBoard'
        | 'learningInterests'
        | 'preferredMode'
        | 'accountRole'
        | 'onboardingCompleted'
      >
    >,
  ) => Promise<UserProfile>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatFirebaseError(err: unknown, providerLabel: 'Google' | 'Apple'): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return `${providerLabel} sign-in window was closed before completing.`;
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open.';
    case 'auth/unauthorized-domain':
      return `Domain "${window.location.hostname}" is not authorized for Firebase OAuth. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/operation-not-allowed':
      return `Sign in with ${providerLabel} is not enabled yet in Firebase Console → Authentication → Sign-in method.`;
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists for this email using your other sign-in provider (Google or Apple).';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication. Check your internet connection.';
    default:
      return err instanceof Error ? err.message : `Unable to sign in with ${providerLabel}.`;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => getCachedUserProfile());
  const [authProvider, setAuthProvider] = useState<'google.com' | 'apple.com' | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const syncFirebaseSession = useCallback(
    async (fbUser: FirebaseUser, explicitRole?: AccountRole): Promise<UserProfile | null> => {
      const idToken = await fbUser.getIdToken();
      setStoredToken(idToken);

      let pendingRole = explicitRole;
      if (!pendingRole) {
        try {
          const saved = sessionStorage.getItem(PENDING_ROLE_KEY);
          if (saved === 'student' || saved === 'teacher') {
            pendingRole = saved;
          }
          sessionStorage.removeItem(PENDING_ROLE_KEY);
        } catch {
          // Ignore
        }
      }

      const data = await apiFetch<{ user: UserProfile; provider?: 'google.com' | 'apple.com' }>(
        '/api/auth/firebase/session',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
          body: JSON.stringify(pendingRole ? { accountRole: pendingRole } : {}),
        },
      );

      cacheUserProfile(data.user);
      setUser(data.user);
      if (data.provider) setAuthProvider(data.provider);
      return data.user;
    },
    [],
  );

  useEffect(() => {
    registerAuthTokenGetter(async () => {
      const current = firebaseAuth.currentUser;
      return current ? current.getIdToken() : null;
    });

    // Complete redirect flow if the user returned from signInWithRedirect
    void getRedirectResult(firebaseAuth).catch(() => {});

    const unsubscribe = onIdTokenChanged(firebaseAuth, async (fbUser) => {
      if (!fbUser) {
        setStoredToken(null);
        cacheUserProfile(null);
        setUser(null);
        setAuthProvider(null);
        setLoading(false);
        return;
      }

      try {
        await syncFirebaseSession(fbUser);
      } catch (err) {
        if (err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
          setStoredToken(null);
          cacheUserProfile(null);
          setUser(null);
        } else {
          const cached = getCachedUserProfile();
          if (cached) setUser(cached);
        }
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      registerAuthTokenGetter(null);
    };
  }, [syncFirebaseSession]);

  const refreshUser = useCallback(async () => {
    const fbUser = firebaseAuth.currentUser;
    if (!fbUser) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      await syncFirebaseSession(fbUser);
    } catch {
      // Keep cached user when offline
    } finally {
      setLoading(false);
    }
  }, [syncFirebaseSession]);

  const signInWithProvider = useCallback(
    async (kind: 'google' | 'apple', accountRole?: AccountRole): Promise<UserProfile | null> => {
      if (accountRole) {
        try {
          sessionStorage.setItem(PENDING_ROLE_KEY, accountRole);
        } catch {
          // Ignore
        }
      }

      const provider = kind === 'google' ? createGoogleProvider() : createAppleProvider();
      const label = kind === 'google' ? 'Google' : 'Apple';

      try {
        const cred = await signInWithPopup(firebaseAuth, provider);
        return await syncFirebaseSession(cred.user, accountRole);
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'auth/popup-blocked') {
          await signInWithRedirect(firebaseAuth, provider);
          return null;
        }
        throw new Error(formatFirebaseError(err, label));
      }
    },
    [syncFirebaseSession],
  );

  const signInWithGoogle = useCallback(
    (accountRole?: AccountRole) => signInWithProvider('google', accountRole),
    [signInWithProvider],
  );

  const signInWithApple = useCallback(
    (accountRole?: AccountRole) => signInWithProvider('apple', accountRole),
    [signInWithProvider],
  );

  const logout = useCallback(async () => {
    try {
      const fbUser = firebaseAuth.currentUser;
      if (fbUser) {
        const token = await fbUser.getIdToken();
        await apiFetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch {
      // Ignore network errors during sign-out
    }
    await signOut(firebaseAuth).catch(() => {});
    setStoredToken(null);
    cacheUserProfile(null);
    setUser(null);
    setAuthProvider(null);
  }, []);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<
          UserProfile,
          | 'name'
          | 'preferredLanguage'
          | 'learningLevel'
          | 'educationBoard'
          | 'learningInterests'
          | 'preferredMode'
          | 'accountRole'
          | 'onboardingCompleted'
        >
      >,
    ) => {
      const data = await apiFetch<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      cacheUserProfile(data.user);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authProvider,
        loading,
        signInWithGoogle,
        signInWithApple,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
