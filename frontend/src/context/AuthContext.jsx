import React, { createContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('accessToken'));
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const freshUser = await authService.getCurrentUser();
    if (freshUser) {
      setUser(freshUser);
    }
    return freshUser;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function verifyAuth() {
      if (token) {
        try {
          const freshUser = await authService.getCurrentUser();
          if (!cancelled && freshUser) {
            setUser(freshUser);
          }
        } catch {
          // Handled by api.js 401 interceptor if unauthorized; keep fallback if network error
        }
      }
      if (!cancelled) {
        setIsLoading(false);
      }
    }

    verifyAuth();

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      cancelled = true;
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [token]);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    const loggedUser = res?.data?.user ?? null;
    const accessToken = res?.data?.accessToken ?? null;
    if (loggedUser) setUser(loggedUser);
    if (accessToken) setToken(accessToken);
    return res;
  }, []);

  const register = useCallback(async (userData) => {
    return await authService.register(userData);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setToken(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem('user', JSON.stringify(nextUser));
    } else {
      localStorage.removeItem('user');
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
