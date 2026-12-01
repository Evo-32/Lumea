'use client';

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import * as api from '@/lib/api';
import type { User } from '@/lib/types';

const TOKEN_KEY = 'lumea:token';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; phone?: string; password: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Keeps the JWT in localStorage for simplicity.
 * For production, consider moving it to an httpOnly cookie set by the API.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (!saved) {
      setLoading(false);
      return;
    }
    api
      .getMe(saved)
      .then((u) => {
        setUser(u);
        setToken(saved);
      })
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const start = useCallback((s: { accessToken: string; user: User }) => {
    localStorage.setItem(TOKEN_KEY, s.accessToken);
    setToken(s.accessToken);
    setUser(s.user);
    return s.user;
  }, []);

  const value: AuthContextValue = {
    user,
    token,
    loading,
    login: async (email, password) => start(await api.login({ email, password })),
    register: async (input) => {
      start(await api.register(input));
    },
    logout: () => {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const noopSubscribe = () => () => {};

export function useAuth() {
  const ctx = useContext(AuthContext);
  // During hydration behave like the server did (signed out, loading) to avoid mismatches.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return hydrated ? ctx : { ...ctx, user: null, token: null, loading: true };
}
