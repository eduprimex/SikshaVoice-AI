const WORKSPACE_ID_KEY = 'sikshavoice_workspace_id';
const API_BASE_OVERRIDE_KEY = 'sikshavoice_api_base';

const ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

let inMemoryWorkspaceId: string | null = null;

function generateWorkspaceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ws_${crypto.randomUUID()}`;
  }
  return `ws_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function getWorkspaceId(): string {
  try {
    const existing = localStorage.getItem(WORKSPACE_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = generateWorkspaceId();
    localStorage.setItem(WORKSPACE_ID_KEY, created);
    return created;
  } catch {
    if (!inMemoryWorkspaceId) {
      inMemoryWorkspaceId = generateWorkspaceId();
    }
    return inMemoryWorkspaceId;
  }
}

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

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Workspace-Id': getWorkspaceId(),
    ...((options.headers as Record<string, string>) || {}),
  };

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
