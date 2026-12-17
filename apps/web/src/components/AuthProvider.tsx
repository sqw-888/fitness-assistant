'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, setToken } from '@/lib/api';
import type { MeResponse, Profile, User } from '@/lib/types';

interface AuthContextValue {
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  onboardingCompleted: boolean;
  refresh: () => Promise<MeResponse | null>;
  setSession: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const refresh = useCallback(async (): Promise<MeResponse | null> => {
    if (!getToken()) {
      setUser(null);
      setProfile(null);
      setReady(true);
      return null;
    }
    try {
      const me = await api<MeResponse>('/auth/me');
      setUser(me.user);
      setProfile(me.profile);
      return me;
    } catch {
      setUser(null);
      setProfile(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onLogout = () => {
      setUser(null);
      setProfile(null);
    };
    window.addEventListener('zhishen:logout', onLogout);
    return () => window.removeEventListener('zhishen:logout', onLogout);
  }, [refresh]);

  const setSession = useCallback(
    (token: string, nextUser: User) => {
      setToken(token);
      setUser(nextUser);
      setProfile(null);
      void refresh();
    },
    [refresh],
  );

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      user,
      profile,
      onboardingCompleted: !!profile?.onboardingCompleted,
      refresh,
      setSession,
      logout,
    }),
    [ready, user, profile, refresh, setSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用');
  return ctx;
}
