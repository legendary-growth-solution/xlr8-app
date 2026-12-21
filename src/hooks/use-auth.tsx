import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { authExpiredEvent } from 'src/services/api/api-client';
import { StaffAccount, staffApi } from 'src/services/api/staff.api';

interface AuthContextType {
  user: StaffAccount | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StaffAccount | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const data = await staffApi.login(identifier, password);
    localStorage.setItem('accessToken', data.access_token);
    setUser(data.user);
  }, []);

  const changePassword = useCallback(async (current: string, next: string) => {
    const data = await staffApi.changePassword(current, next);
    localStorage.setItem('accessToken', data.access_token);
    setUser(data.user);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const onExpired = () => { logout(); };
    window.addEventListener(authExpiredEvent, onExpired);

    async function restore() {
      try {
        if (localStorage.getItem('accessToken')) {
          const account = await staffApi.me(controller.signal);
          if (!controller.signal.aborted) setUser(account);
        }
      } catch {
        if (!controller.signal.aborted) setUser(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    restore();
    return () => {
      controller.abort();
      window.removeEventListener(authExpiredEvent, onExpired);
    };
  }, [logout]);

  const value = useMemo(() => ({
    user, loading, isAuthenticated: Boolean(user), login, logout, changePassword,
  }), [user, loading, login, logout, changePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
