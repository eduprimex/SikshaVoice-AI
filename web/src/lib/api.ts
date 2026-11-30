const TOKEN_KEY = 'sikshavoice_access_token';
const USER_CACHE_KEY = 'sikshavoice_user_cache';
const API_BASE_OVERRIDE_KEY = 'sikshavoice_api_base';

const ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getApiBaseUrl(): string {
  try {
    const override = (localStorage.getItem(API_BASE_OVERRIDE_KEY) || '').trim().replace(/\/+$/, '');
    if (override) return override;
  } catch {
    // Ignore
  }
  return ENV_API_BASE;
}

export function setApiBaseUrlOverride(url: string | null): void {
  try {
    if (url && url.trim()) {
      localStorage.setItem(API_BASE_OVERRIDE_KEY, url.trim().replace(/\/+$/, ''));
    } else {
      localStorage.removeItem(API_BASE_OVERRIDE_KEY);
    }
  } catch {
    // Ignore
  }
}

type TokenGetter = () => Promise<string | null>;
let tokenGetter: TokenGetter | null = null;

export function registerAuthTokenGetter(fn: TokenGetter | null): void {
  tokenGetter = fn;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryable: boolean;

  constructor(message: string, status: number, code = 'API_ERROR', retryable = false) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let token = getStoredToken();
  if (tokenGetter) {
    const freshToken = await tokenGetter().catch(() => null);
    if (freshToken) {
      token = freshToken;
      setStoredToken(freshToken);
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach SikshaVoice server. Please check your internet connection and retry.',
      0,
      'NETWORK_ERROR',
      true,
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    retryable?: boolean;
  };

  if (!response.ok) {
    throw new ApiClientError(
      data.error || `Request failed with status ${response.status}`,
      response.status,
      data.code || 'HTTP_ERROR',
      Boolean(data.retryable),
    );
  }

  return data as T;
}
