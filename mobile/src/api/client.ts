import { Platform } from 'react-native';
import type { AuthPayload, Dashboard, Paginated, PaymentRecord, Todo, UserSummary } from './contracts';

const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
const defaultHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
export const API_BASE_URL = (configuredBaseUrl || `http://${defaultHost}:8080/api/v1`).replace(/\/$/, '');
export const API_TIMEOUT_MS = Number(process.env.EXPO_PUBLIC_API_TIMEOUT_MS || 30000);

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, string[]>;

  constructor(status: number, code: string, message: string, details: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function userFacingError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return 'Too many attempts. Please wait and try again.';
    if (error.status === 401) return 'Your session is no longer valid. Please sign in again.';
    if (error.status >= 500) return 'The service is temporarily unavailable. Please retry.';
    return error.message;
  }
  if (error instanceof Error && error.message === 'NETWORK_ERROR') {
    return 'Cannot connect to KuraLife. Check the local API connection and retry.';
  }
  return 'Something went wrong. Please retry.';
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers, signal: controller.signal });
    const payload = (await response.json().catch(() => null)) as {
      data?: T;
      error?: { code?: string; message?: string; details?: Record<string, string[]> };
    } | null;
    if (!response.ok) {
      throw new ApiError(
        response.status,
        payload?.error?.code || 'API_ERROR',
        payload?.error?.message || 'The request failed.',
        payload?.error?.details || {},
      );
    }
    return payload?.data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error('NETWORK_ERROR');
  } finally {
    clearTimeout(timeout);
  }
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

export const api = {
  auth: {
    register: (body: { email: string; password: string; password_confirmation: string; display_name?: string }) =>
      request<AuthPayload>('/auth/register', { method: 'POST', ...json(body) }),
    login: (body: { email: string; password: string }) =>
      request<AuthPayload>('/auth/login', { method: 'POST', ...json(body) }),
    session: (token: string) => request<{ user: UserSummary }>('/auth/session', {}, token),
    logout: (token: string) => request<null>('/auth/logout', { method: 'POST' }, token),
  },
  profile: {
    get: (token: string) => request<{ user: UserSummary }>('/me', {}, token),
    update: (token: string, displayName: string | null) =>
      request<{ user: UserSummary }>('/me', { method: 'PATCH', ...json({ display_name: displayName }) }, token),
  },
  dashboard: {
    get: (token: string, billingMonth?: string) =>
      request<Dashboard>(`/dashboard${billingMonth ? `?billing_month=${encodeURIComponent(billingMonth)}` : ''}`, {}, token),
    payments: (token: string, billingMonth: string) =>
      request<{ payment_records: PaymentRecord[] }>('/dashboard/payments?billing_month='+encodeURIComponent(billingMonth), {}, token),
  },
  paymentRecords: {
    update: (token: string, id: number, body: { record_title?: string; due_at?: string | null; payment_state?: PaymentRecord['payment_state']; paid_at?: string | null }) =>
      request<{ payment_record: PaymentRecord }>(`/payment-records/${id}`, { method: 'PATCH', ...json(body) }, token),
    delete: (token: string, id: number) => request<null>(`/payment-records/${id}`, { method: 'DELETE' }, token),
  },
  todos: {
    list: (token: string, view: 'all' | 'overdue' | 'due_soon' | 'completed' = 'all') =>
      request<{ todos: Todo[] }>(`/todos?view=${view}&sort=due_at_asc`, {}, token),
    create: (token: string, body: { title: string; due_at?: string | null }) =>
      request<{ todo: Todo }>('/todos', { method: 'POST', ...json(body) }, token),
    complete: (token: string, id: number) => request<{ todo: Todo }>(`/todos/${id}/complete`, { method: 'POST' }, token),
  },
};

export type ApiClient = typeof api;
