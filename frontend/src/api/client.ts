import { config } from '../config';

/** Error codes produced by the backend (api/responses/*), see docs/ARCHITECTURE.md. */
export const API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'UPSTREAM_ERROR',
  'CONSENT_REQUIRED',
  'SERVER_ERROR',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export type ApiErrorDetails = Record<string, unknown>;

/** Shape of the backend error body: {error:{code,message,details?}}. */
export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetails;
  };
}

export const GENERIC_ERROR_MESSAGE = 'An unexpected error occurred. Please try again later.';
export const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Please try again later.';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: ApiErrorDetails;

  constructor(status: number, code: ApiErrorCode, message: string, details?: ApiErrorDetails) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

/** Async provider of a Bearer access token; returns null/undefined when none is available. */
export type TokenProvider = () => Promise<string | null | undefined>;

export interface ApiClientOptions {
  baseUrl?: string;
  getToken?: TokenProvider;
}

export interface RequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiClient {
  readonly baseUrl: string;
  buildUrl(path: string): string;
  request<T>(method: HttpMethod, path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  get<T>(path: string, options?: RequestOptions): Promise<T>;
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  delete<T = void>(path: string, options?: RequestOptions): Promise<T>;
}

/**
 * Joins a base URL and a resource path with exactly one '/' between them.
 * joinUrl('/api/', '/health') === '/api/health'; joinUrl('/api', 'health') === '/api/health'.
 */
export function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  const resource = path.replace(/^\/+/, '');
  if (resource === '') {
    return base === '' ? '/' : base;
  }
  return `${base}/${resource}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === 'string' && (API_ERROR_CODES as readonly string[]).includes(value);
}

function safeParseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name: unknown }).name === 'AbortError'
  );
}

function toApiError(status: number, text: string): ApiError {
  const parsed = text.trim() === '' ? undefined : safeParseJson(text);
  if (isRecord(parsed) && isRecord(parsed.error)) {
    const { code, message, details } = parsed.error;
    return new ApiError(
      status,
      isApiErrorCode(code) ? code : 'SERVER_ERROR',
      typeof message === 'string' && message.trim() !== '' ? message : GENERIC_ERROR_MESSAGE,
      isRecord(details) ? details : undefined,
    );
  }
  return new ApiError(status, 'SERVER_ERROR', GENERIC_ERROR_MESSAGE);
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const baseUrl = options.baseUrl ?? config.apiBaseUrl;
  const getToken = options.getToken;

  const buildUrl = (path: string): string => joinUrl(baseUrl, path);

  async function request<T>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    requestOptions: RequestOptions = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...requestOptions.headers,
    };

    const init: RequestInit = { method, headers };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    if (requestOptions.signal) {
      init.signal = requestOptions.signal;
    }

    if (getToken) {
      const token = await getToken();
      if (typeof token === 'string' && token !== '') {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    let response: Response;
    try {
      response = await fetch(buildUrl(path), init);
    } catch (error) {
      if (isAbortError(error)) {
        throw error;
      }
      throw new ApiError(0, 'SERVER_ERROR', NETWORK_ERROR_MESSAGE);
    }

    const text = response.status === 204 ? '' : await response.text();

    if (!response.ok) {
      throw toApiError(response.status, text);
    }

    if (text.trim() === '') {
      return undefined as T;
    }

    const parsed = safeParseJson(text);
    if (parsed === undefined) {
      throw new ApiError(response.status, 'SERVER_ERROR', GENERIC_ERROR_MESSAGE);
    }
    return parsed as T;
  }

  return {
    baseUrl,
    buildUrl,
    request,
    get: <T>(path: string, opts?: RequestOptions) => request<T>('GET', path, undefined, opts),
    post: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
      request<T>('POST', path, body, opts),
    put: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
      request<T>('PUT', path, body, opts),
    patch: <T>(path: string, body?: unknown, opts?: RequestOptions) =>
      request<T>('PATCH', path, body, opts),
    delete: <T = void>(path: string, opts?: RequestOptions) =>
      request<T>('DELETE', path, undefined, opts),
  };
}

/** Default client using config.apiBaseUrl. Auth token provider is added by a later task. */
export const apiClient: ApiClient = createApiClient();
