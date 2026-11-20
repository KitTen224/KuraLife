import { Platform } from 'react-native';
import type { AnalysisResult, AnalysisRetryResponse, AnalysisSessionResponse, AnalysisUploadResponse, AuthPayload, Dashboard, NotificationPermissionStatus, NotificationSettings, Paginated, PaymentRecord, PaymentSchedule, TaskPlan, Todo, TodoNotificationInput, UserDevice, UserSummary } from './contracts';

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

export type NetworkErrorKind = 'fetch' | 'timeout' | 'abort';

function isDevelopmentRuntime(): boolean {
  return (globalThis as typeof globalThis & { __DEV__?: boolean }).__DEV__ === true;
}

export class NetworkError extends Error {
  readonly kind: NetworkErrorKind;
  readonly nativeErrorType?: string;
  readonly nativeErrorMessage?: string;

  constructor(kind: NetworkErrorKind, nativeError?: unknown) {
    super('NETWORK_ERROR');
    this.name = 'NetworkError';
    this.kind = kind;
    if (isDevelopmentRuntime()) {
      this.nativeErrorType = nativeError instanceof Error ? nativeError.name || 'Error' : typeof nativeError;
      this.nativeErrorMessage = nativeError instanceof Error ? nativeError.message : undefined;
    }
  }
}

export function userFacingError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return 'Too many attempts. Please wait and try again.';
    if (error.status === 401) return 'Your session is no longer valid. Please sign in again.';
    if (error.status >= 500) return 'The service is temporarily unavailable. Please retry.';
    const detailText = Object.values(error.details).flat().filter(Boolean).join(' ');
    return detailText ? `${error.message} ${detailText}` : error.message;
  }
  if (error instanceof NetworkError || (error instanceof Error && error.message === 'NETWORK_ERROR')) {
    return 'Cannot connect to KuraLife. Check the local API connection and retry.';
  }
  return 'Something went wrong. Please retry.';
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body && !isFormData) headers.set('Content-Type', 'application/json');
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
    const nativeErrorName = error instanceof Error ? error.name : '';
    const kind: NetworkErrorKind = controller.signal.aborted
      ? 'timeout'
      : nativeErrorName === 'AbortError'
        ? 'abort'
        : 'fetch';
    throw new NetworkError(kind, error);
  } finally {
    clearTimeout(timeout);
  }
}

const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });
const PAYMENT_RECORDS_PAGE_SIZE = 20;
const listPaymentRecords = (token: string, page = 1) => request<{ payment_records: PaymentRecord[] }>(
  `/payment-records?per_page=${PAYMENT_RECORDS_PAGE_SIZE}${page > 1 ? `&page=${page}` : ''}`,
  {},
  token,
);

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
    update: (token: string, changes: { display_name?: string | null; ui_language?: import('../localization/types').UiLanguagePreference }) =>
      request<{ user: UserSummary }>('/me', { method: 'PATCH', ...json(changes) }, token),
  },
  notifications: {
    settings: {
      get: (token: string) => request<{ notification_settings: NotificationSettings }>('/me/notification-settings', {}, token),
      update: (token: string, appNotificationEnabled: boolean) =>
        request<{ notification_settings: NotificationSettings }>('/me/notification-settings', { method: 'PATCH', ...json({ app_notification_enabled: appNotificationEnabled }) }, token),
    },
    devices: {
      register: (token: string, body: { installation_key: string; platform: 'ios' | 'android'; os_permission_status: NotificationPermissionStatus; push_token?: string }) =>
        request<{ device: UserDevice }>('/me/devices', { method: 'POST', ...json(body) }, token),
      revoke: (token: string, deviceId: number) => request<null>(`/me/devices/${deviceId}`, { method: 'DELETE' }, token),
    },
  },
  dashboard: {
    get: (token: string, billingMonth?: string) =>
      request<Dashboard>(`/dashboard${billingMonth ? `?billing_month=${encodeURIComponent(billingMonth)}` : ''}`, {}, token),
    payments: (token: string, billingMonth: string) =>
      request<{ payment_records: PaymentRecord[] }>('/dashboard/payments?billing_month='+encodeURIComponent(billingMonth), {}, token),
  },
  paymentRecords: {
    list: listPaymentRecords,
    listAll: async (token: string) => {
      const paymentRecords: PaymentRecord[] = [];
      const seenIds = new Set<number>();
      let page = 1;
      let pageRecords: PaymentRecord[];
      do {
        ({ payment_records: pageRecords } = await listPaymentRecords(token, page));
        if (pageRecords.some((record) => seenIds.has(record.payment_record_id))) {
          throw new Error('Payment record pagination repeated a page.');
        }
        pageRecords.forEach((record) => seenIds.add(record.payment_record_id));
        paymentRecords.push(...pageRecords);
        page += 1;
      } while (pageRecords.length === PAYMENT_RECORDS_PAGE_SIZE);
      return { payment_records: paymentRecords };
    },
    create: (token: string, body: { record_title: string; category_code: string; billing_month: string; payment_state: PaymentRecord['payment_state']; paid_at?: string | null; payment_schedule_id?: number | null; todo_id?: number | null }) =>
      request<{ payment_record: PaymentRecord }>('/payment-records', { method: 'POST', ...json(body) }, token),
    update: (token: string, id: number, body: { record_title?: string; due_at?: string | null; payment_state?: PaymentRecord['payment_state']; paid_at?: string | null; payment_schedule_id?: number | null }) =>
      request<{ payment_record: PaymentRecord }>(`/payment-records/${id}`, { method: 'PATCH', ...json(body) }, token),
    delete: (token: string, id: number) => request<null>(`/payment-records/${id}`, { method: 'DELETE' }, token),
  },
  paymentSchedules: {
    list: (token: string) => request<{ payment_schedules: PaymentSchedule[] }>('/payment-schedules', {}, token),
    create: (token: string, body: { schedule_title: string; category_code: string; payment_method: PaymentSchedule['payment_method']; start_month: string; end_month: string }) =>
      request<{ payment_schedule: PaymentSchedule }>('/payment-schedules', { method: 'POST', ...json(body) }, token),
    update: (token: string, id: number, body: Partial<Pick<PaymentSchedule, 'schedule_title' | 'category_code' | 'payment_method' | 'start_month' | 'end_month'>>) =>
      request<{ payment_schedule: PaymentSchedule }>(`/payment-schedules/${id}`, { method: 'PATCH', ...json(body) }, token),
    delete: (token: string, id: number) => request<null>(`/payment-schedules/${id}`, { method: 'DELETE' }, token),
  },
  todos: {
    list: (token: string, view: 'all' | 'overdue' | 'due_soon' | 'completed' = 'all', sort: 'due_at_asc' | 'importance_desc' | 'created_at_desc' = 'due_at_asc') =>
      request<{ todos: Todo[] }>(`/todos?view=${view}&sort=${sort}`, {}, token),
    create: (token: string, body: { title: string; action?: string | null; important_note?: string | null; category_code?: string; importance_code?: string; due_at?: string | null; source_page_no?: number | null; amount_minor?: number | null; currency_code?: string | null; billing_month?: string | null; payment_detected?: boolean; notification?: TodoNotificationInput }, idempotencyKey?: string) =>
      request<{ todo: Todo }>('/todos', { method: 'POST', headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined, ...json(body) }, token),
    update: (token: string, id: number, body: { title?: string; due_at?: string | null; notification?: TodoNotificationInput }) =>
      request<{ todo: Todo }>(`/todos/${id}`, { method: 'PATCH', ...json(body) }, token),
    complete: (token: string, id: number) => request<{ todo: Todo }>(`/todos/${id}/complete`, { method: 'POST' }, token),
    delete: (token: string, id: number) => request<{ deleted: boolean }>(`/todos/${id}`, { method: 'DELETE' }, token),
  },
  taskPlans: {
    create: (token: string, body: {
      title: string;
      document_type_code: string;
      document_importance_code: string;
      due_at: string | null;
      notification?: TodoNotificationInput;
      goal: {
        title: string;
        action: string;
        important_note: string | null;
        category_code: string;
        importance_code: string;
        due_at: string | null;
        source_page_no: number | null;
        amount_minor: number | null;
        currency_code: string | null;
        billing_month: string | null;
        payment_detected: boolean;
      };
      subtasks: Array<{
        candidate_key: string;
        title: string;
        action: string;
        important_note: string | null;
        category_code: string;
        importance_code: string;
        due_at: string | null;
        source_page_no: number | null;
        amount_minor: number | null;
        currency_code: string | null;
        billing_month: string | null;
        payment_detected: boolean;
      }>;
    }, idempotencyKey: string) =>
      request<{ task_plan: TaskPlan }>('/task-plans', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, ...json(body) }, token),
    get: (token: string, id: number) => request<{ task_plan: TaskPlan }>(`/task-plans/${id}`, {}, token),
  },
  analysis: {
    create: (token: string, body: FormData) =>
      request<AnalysisUploadResponse>('/analysis-sessions', { method: 'POST', body }, token),
    retry: (token: string, id: number | string) =>
      request<AnalysisRetryResponse>(`/analysis-sessions/${encodeURIComponent(String(id))}/retry`, { method: 'POST' }, token),
    get: (token: string, id: number | string) =>
      request<AnalysisSessionResponse>(`/analysis-sessions/${encodeURIComponent(String(id))}`, {}, token),
    cancel: (token: string, id: number | string) =>
      request<{ analysis_session_id: number | string; status: 'cancelled' }>(`/analysis-sessions/${encodeURIComponent(String(id))}`, { method: 'DELETE' }, token),
  },
};

export type ApiClient = typeof api;
