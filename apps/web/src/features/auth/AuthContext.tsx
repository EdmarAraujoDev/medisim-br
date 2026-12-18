import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  UserStats,
} from '@medisim/shared-types';
import {
  fetchAuthMe,
  loginUser,
  registerUser,
  setUnauthorizedHandler,
  updateAuthProfile,
} from '../../services/api-client';
import {
  clearStoredAuth,
  getStoredAuth,
  setStoredAuth,
} from '../../services/auth-storage';
import { useClinicalUiStore } from '../../stores/clinical-ui.store';

interface AuthContextValue {
  user: AuthUser | null;
  stats: UserStats | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const resetForSession = useClinicalUiStore((state) => state.resetForSession);

  const [user, setUser] = useState<AuthUser | null>(
    () => getStoredAuth()?.user ?? null,
  );
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(getStoredAuth()),
  );

  const logout = useCallback(() => {
    clearStoredAuth();
    setUser(null);
    setStats(null);
    resetForSession(null);
    queryClient.clear();
    void navigate('/login', { replace: true });
  }, [navigate, queryClient, resetForSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearStoredAuth();
      setUser(null);
      setStats(null);
      resetForSession(null);
      queryClient.clear();
      void navigate('/login', { replace: true });
    });

    return () => setUnauthorizedHandler(null);
  }, [navigate, queryClient, resetForSession]);

  const refreshProfile = useCallback(async () => {
    const stored = getStoredAuth();
    if (!stored) {
      setUser(null);
      setStats(null);
      setIsLoading(false);
      return;
    }
    try {
      const profile = await fetchAuthMe();
      setUser(profile.user);
      setStats(profile.stats);
      setStoredAuth({ ...stored, user: profile.user });
    } catch {
      clearStoredAuth();
      setUser(null);
      setStats(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const res = await loginUser(payload);
      setStoredAuth({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      setUser(res.user);
      queryClient.clear();
      try {
        const profile = await fetchAuthMe();
        setStats(profile.stats);
      } catch {
        setStats(null);
      }
      void navigate('/plantao', { replace: true });
    },
    [navigate, queryClient],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const res = await registerUser(payload);
      setStoredAuth({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      setUser(res.user);
      queryClient.clear();
      setStats({
        totalSessions: 0,
        completedCases: 0,
        activeSessions: 0,
        averageScore: null,
      });
      void navigate('/plantao', { replace: true });
    },
    [navigate, queryClient],
  );

  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const updated = await updateAuthProfile(payload);
    setUser(updated);
    const stored = getStoredAuth();
    if (stored) {
      setStoredAuth({ ...stored, user: updated });
    }
    return updated;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
