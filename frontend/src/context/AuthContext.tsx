"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import api, {
  AUTH_UNAUTHORIZED_EVENT,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from "@/lib/api";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UserDto,
  UserRole,
} from "@/types/api";

interface AuthContextValue {
  user: UserDto | null;
  token: string | null;
  loading: boolean;
  login: (payload: LoginRequest) => Promise<AuthResponse>;
  register: (payload: RegisterRequest) => Promise<AuthResponse>;
  logout: () => void;
  hasRole: (...roles: UserRole[]) => boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isSameUser(a: UserDto | null, b: UserDto): boolean {
  if (!a) return false;
  return (
    a.id === b.id &&
    a.fullName === b.fullName &&
    a.email === b.email &&
    a.role === b.role &&
    a.active === b.active &&
    a.createdAt === b.createdAt
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserDto | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const authEpochRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const verifySession = useCallback(async () => {
    const epoch = ++authEpochRef.current;
    const storedToken = getStoredToken();
    if (!storedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    const cachedUser = getStoredUser();
    setToken(storedToken);
    if (cachedUser) {
      // Optimistic hydration: render protected pages and fire page fetches immediately
      // while validating /auth/me silently in the background.
      setUser(cachedUser);
      setLoading(false);
    }

    try {
      const { data } = await api.get<UserDto>("/auth/me");
      if (!mountedRef.current || authEpochRef.current !== epoch) return;
      if (!isSameUser(cachedUser, data)) {
        setUser(data);
        setStoredAuth(storedToken, data);
      }
      setToken(storedToken);
    } catch (err) {
      if (!mountedRef.current || authEpochRef.current !== epoch) return;
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      if (status === 401 || !cachedUser) {
        if (getStoredToken() === storedToken) {
          clearStoredAuth();
        }
        setUser(null);
        setToken(null);
        if (status === 401 && typeof window !== "undefined") {
          const path = window.location.pathname;
          if (path !== "/" && !path.startsWith("/login") && !path.startsWith("/register")) {
            router.replace("/login");
          }
        }
      }
    } finally {
      if (mountedRef.current && authEpochRef.current === epoch) {
        setLoading(false);
      }
    }
  }, [router]);

  useEffect(() => {
    void verifySession();
  }, [verifySession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      authEpochRef.current += 1;
      setUser(null);
      setToken(null);
      setLoading(false);
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (payload: LoginRequest) => {
    const { data } = await api.post<AuthResponse>("/auth/login", payload);
    authEpochRef.current += 1;
    setStoredAuth(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    setLoading(false);
    return data;
  }, []);

  const register = useCallback(async (payload: RegisterRequest) => {
    const { data } = await api.post<AuthResponse>("/auth/register", payload);
    authEpochRef.current += 1;
    setStoredAuth(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    setLoading(false);
    return data;
  }, []);

  const logout = useCallback(() => {
    authEpochRef.current += 1;
    clearStoredAuth();
    setUser(null);
    setToken(null);
    setLoading(false);
    router.replace("/login");
  }, [router]);

  const hasRole = useCallback(
    (...roles: UserRole[]) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      hasRole,
      refreshUser: verifySession,
    }),
    [user, token, loading, login, register, logout, hasRole, verifySession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
