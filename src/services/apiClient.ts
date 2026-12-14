const BACKEND_URL = (
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000/api'
).replace(/\/$/, '');

// Token únicamente en memoria RAM volátil (nunca en localStorage/sessionStorage)
let inMemoryToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;
let activeRefreshPromise: Promise<{ accessToken: string }> | null = null;

export const setInMemoryToken = (token: string | null) => {
  inMemoryToken = token || null;
};

export const getInMemoryToken = () => inMemoryToken;

export const clearInMemoryToken = () => {
  inMemoryToken = null;
};

export const setOnUnauthorized = (handler: (() => void) | null) => {
  onUnauthorizedHandler = handler;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface ApiRequestOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

const buildUrl = (endpoint: string): string => {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${BACKEND_URL}${cleanEndpoint}`;
};

const extractErrorMessage = (errBody: unknown, fallback: string): string => {
  const body = errBody as { message?: string | string[] } | null;
  if (Array.isArray(body?.message)) {
    return body.message.join(' • ');
  }
  if (typeof body?.message === 'string' && body.message.trim()) {
    return body.message;
  }
  return fallback;
};

const refreshSession = async (): Promise<{ accessToken: string }> => {
  if (!activeRefreshPromise) {
    activeRefreshPromise = (async () => {
      const response = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.accessToken) {
        clearInMemoryToken();
        throw new ApiError(
          extractErrorMessage(
            body,
            'Tu sesión administrativa venció o fue cerrada.',
          ),
          response.status,
        );
      }

      setInMemoryToken(body.accessToken);
      return body as { accessToken: string };
    })().finally(() => {
      activeRefreshPromise = null;
    });
  }
  return activeRefreshPromise;
};

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { skipAuthRefresh = false, ...fetchOptions } = options;

  const executeFetch = async () => {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(fetchOptions.headers as Record<string, string> | undefined),
    };

    if (
      fetchOptions.body &&
      !(fetchOptions.body instanceof FormData) &&
      !headers['Content-Type']
    ) {
      headers['Content-Type'] = 'application/json';
    }

    if (inMemoryToken && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${inMemoryToken}`;
    }

    const config: RequestInit = {
      ...fetchOptions,
      headers,
      credentials: 'include',
    };

    if (
      !config.signal &&
      typeof AbortSignal !== 'undefined' &&
      typeof AbortSignal.timeout === 'function'
    ) {
      config.signal = AbortSignal.timeout(30000);
    }

    return fetch(buildUrl(endpoint), config);
  };

  let response: Response;
  try {
    response = await executeFetch();
  } catch (error) {
    const err = error as Error | undefined;
    throw new ApiError(
      err?.name === 'TimeoutError'
        ? 'El servidor tardó demasiado en responder.'
        : 'No fue posible conectar con el servidor de Catherino.',
      0,
    );
  }

  if (response.status === 401 && !skipAuthRefresh) {
    try {
      await refreshSession();
      response = await executeFetch();
    } catch {
      clearInMemoryToken();
      onUnauthorizedHandler?.();
      throw new ApiError('Tu sesión administrativa venció o fue cerrada.', 401);
    }
  }

  if (!response.ok) {
    let errBody: unknown = null;
    try {
      errBody = await response.json();
    } catch {
      // respuesta no JSON
    }
    if (response.status === 401 && !skipAuthRefresh) {
      clearInMemoryToken();
      onUnauthorizedHandler?.();
    }
    throw new ApiError(
      extractErrorMessage(errBody, `Error ${response.status} en la solicitud.`),
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const sp = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== '') {
      sp.set(key, String(val));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}
