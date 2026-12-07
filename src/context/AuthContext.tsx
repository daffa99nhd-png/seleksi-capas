import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, setMemoryToken } from '../lib/api';
import type { AuthUser, PublicBootstrap } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  bootstrap: PublicBootstrap | null;
  refreshBootstrap: () => Promise<void>;
  refreshSession: () => Promise<void>;
  loginSuccess: (user: AuthUser, token?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [bootstrap, setBootstrap] = useState<PublicBootstrap | null>(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiFetch<PublicBootstrap>('/api/public/bootstrap');
      setBootstrap(data);
    } catch (err) {
      console.error('Bootstrap load error:', err);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiFetch<{ authenticated: boolean; user: AuthUser | null }>('/api/auth/me');
      setUser(data.authenticated ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    refreshSession();
  }, [refreshBootstrap, refreshSession]);

  const loginSuccess = useCallback((loggedUser: AuthUser, token?: string) => {
    if (token) setMemoryToken(token);
    setUser(loggedUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setMemoryToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        bootstrap,
        refreshBootstrap,
        refreshSession,
        loginSuccess,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
