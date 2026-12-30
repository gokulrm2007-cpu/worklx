import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { getAccessToken, setTokens, clearTokens } from '../services/api';

const AuthContext = createContext(null);

export const getRoleDashboardPath = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'worker') return '/worker/dashboard';
  return '/seeker/dashboard';
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      clearTokens();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async ({ email, password, expectedRole, remember = true }) => {
    const { data } = await api.post('/auth/login', { email, password, expectedRole });
    setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken, remember });
    setUser(data.user);
    return data;
  };

  const register = async (payload, isFormData = false) => {
    const { data } = await api.post(
      '/auth/register',
      payload,
      isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    if (data.accessToken) {
      setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken, remember: true });
      setUser(data.user);
    }
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout network errors
    } finally {
      clearTokens();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: fetchMe,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
