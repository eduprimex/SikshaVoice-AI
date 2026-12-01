import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getWorkspaceId } from '../lib/api';
import { cacheUserProfile, getCachedUserProfile } from '../lib/offlineCache';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile;
  loading: boolean;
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

function createDefaultWorkspaceProfile(): UserProfile {
  return {
    id: `guest_${getWorkspaceId()}`,
    name: 'Learner',
    email: '',
    preferredLanguage: 'hinglish',
    learningLevel: '',
    educationBoard: '',
    learningInterests: [],
    preferredMode: 'voice',
    accountRole: 'student',
    onboardingCompleted: true,
    createdAt: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile>(
    () => getCachedUserProfile() || createDefaultWorkspaceProfile(),
  );
  const [loading] = useState<boolean>(false);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: UserProfile }>('/api/auth/me');
      if (data.user) {
        cacheUserProfile(data.user);
        setUser(data.user);
      }
    } catch {
      // Keep cached/default workspace profile when offline or server unavailable
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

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
        loading,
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
