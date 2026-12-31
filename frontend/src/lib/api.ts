import axios, { AxiosError } from "axios";
import type { ApiErrorResponse, ExtractedApiError, UserDto } from "@/types/api";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export const AUTH_TOKEN_KEY = "sms_auth_token";
export const AUTH_USER_KEY = "sms_auth_user";
export const AUTH_UNAUTHORIZED_EVENT = "sms:unauthorized";

const AUTH_PATHS = ["/login", "/register"];
const PUBLIC_AUTH_ENDPOINTS = ["/auth/login", "/auth/register"];

function isPublicAuthEndpoint(url?: string): boolean {
  if (!url) return false;
  return PUBLIC_AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
}

function extractBearerToken(headers: unknown): string | null {
  if (!headers || typeof headers !== "object") return null;
  const headerMap = headers as Record<string, unknown> & {
    get?: (name: string) => unknown;
  };
  const raw =
    typeof headerMap.get === "function"
      ? headerMap.get("Authorization")
      : headerMap.Authorization ?? headerMap.authorization;
  if (typeof raw !== "string") return null;
  return raw.startsWith("Bearer ") ? raw.slice(7).trim() : null;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuth(token: string, user: UserDto): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredUser(): UserDto | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserDto;
  } catch {
    return null;
  }
}

export function clearStoredAuth(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    if (!isPublicAuthEndpoint(config.url)) {
      const token = getStoredToken();
      if (token) {
        config.headers = config.headers ?? {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      if (isPublicAuthEndpoint(error.config?.url)) {
        return Promise.reject(error);
      }

      const requestToken = extractBearerToken(error.config?.headers);
      const currentToken = getStoredToken();
      if (requestToken && currentToken && requestToken !== currentToken) {
        return Promise.reject(error);
      }

      const currentPath = window.location.pathname;
      const isPublicPage =
        currentPath === "/" ||
        AUTH_PATHS.some((path) => currentPath.startsWith(path));

      clearStoredAuth();
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));

      if (!isPublicPage) {
        window.location.replace("/login");
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(err: unknown): ExtractedApiError {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    const data = err.response?.data;
    const status = err.response?.status;

    if (data && typeof data === "object") {
      const fieldErrors =
        data.fieldErrors && typeof data.fieldErrors === "object"
          ? data.fieldErrors
          : {};
      const message =
        data.message ||
        data.error ||
        (status === 403
          ? "You do not have permission to perform this action."
          : status === 404
            ? "The requested resource was not found."
            : status === 409
              ? "This record conflicts with an existing entry."
              : "Something went wrong while communicating with the server.");
      return { message, fieldErrors, status };
    }

    if (err.code === "ERR_NETWORK" || !err.response) {
      return {
        message:
          "Unable to reach the server. Please verify the backend API is running and try again.",
        fieldErrors: {},
      };
    }

    return {
      message: err.message || "Unexpected network error.",
      fieldErrors: {},
      status,
    };
  }

  if (err instanceof Error) {
    return { message: err.message, fieldErrors: {} };
  }

  return {
    message: "An unexpected error occurred. Please try again.",
    fieldErrors: {},
  };
}

export default api;
