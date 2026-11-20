export type UserSummary = {
  user_id: string;
  email: string;
  display_name: string | null;
  ui_language: import('../localization/types').UiLanguagePreference;
  account_status: string;
};

export type NotificationPermissionStatus = 'granted' | 'provisional' | 'denied';

export type NotificationSettings = {
  app_notification_enabled: boolean;
  lead_days: number[];
  time: string;
  timezone: string;
};

export type TodoNotificationInput = {
  enabled: boolean;
  lead_days?: Array<1 | 3 | 7>;
};

export type TodoNotificationSummary = {
  enabled: boolean;
  lead_days: Array<1 | 3 | 7>;
  time: string;
  timezone: string;
};

export type UserDevice = {
  device_id: number;
  platform: 'ios' | 'android';
  os_permission_status: NotificationPermissionStatus;
  revoked_at: string | null;
};

export type AuthPayload = {
  user: UserSummary;
  access_token: string;
  token_type: 'Bearer';
  expires_at: string;
};

export type Todo = {
  todo_id: number;
  task_plan_id: number | null;
  parent_todo_id: number | null;
  role: 'standalone' | 'goal' | 'subtask';
  sort_order: number;
  source_page_no: number | null;
  title: string;
  action: string | null;
  important_note: string | null;
  category_code: string;
  importance_code: string;
  due_at: string | null;
  amount_minor: number | null;
  currency_code: string | null;
  status_code: 'open' | 'completed' | 'deleted';
  completed_at: string | null;
  created_from: string;
  created_at: string;
  updated_at: string;
  payment_record_ids?: number[];
  notification: TodoNotificationSummary;
};

export type TaskPlan = {
  task_plan_id: number;
  title: string;
  document_type_code: string;
  document_importance_code: string;
  due_at: string | null;
  status_code: 'open' | 'completed' | 'deleted';
  progress: { completed: number; total: number };
  goal: Todo | null;
  subtasks: Todo[];
};

export type PaymentRecord = {
  payment_record_id: number;
  todo_id: number | null;
  payment_schedule_id: number | null;
  record_title: string;
  category_code: string;
  billing_month: string | null;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  payment_state: 'unpaid' | 'paid_by_user' | 'unconfirmed';
  amount_minor: number | null;
  currency_code: string | null;
  created_at: string;
  updated_at: string;
};

export type PaymentSchedule = {
  payment_schedule_id: number;
  schedule_title: string;
  category_code: string;
  payment_method: 'convenience_store' | 'bank_transfer' | 'automatic_card' | 'other';
  start_month: string;
  end_month: string;
  payment_records: PaymentRecord[];
  created_at: string;
  updated_at: string;
};

export type Dashboard = {
  priority_summary: {
    open_count: number;
    completed_count: number;
    overdue_count: number;
    due_soon_count: number;
  };
  todo_preview: {
    upcoming: Todo[];
    overdue: Todo[];
  };
  payment_summary: {
    billing_month: string;
    record_count: number;
    state_counts: Record<PaymentRecord['payment_state'], number>;
    totals_by_currency: Array<{
      currency_code: string;
      amount_minor: number;
      record_count: number;
    }>;
  };
};

export type Paginated<T> = {
  items: T[];
  meta: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
};

export type AnalysisSessionStatus = 'queued' | 'analyzing' | 'result' | 'error' | 'cancelled' | 'expired';

export type AnalysisUploadResponse = {
  analysis_session_id: number | string;
  status: 'queued';
  retry_count: number;
  quota_remaining?: number;
};

export type AnalysisRetryResponse = AnalysisUploadResponse;

export type AnalysisCandidate = {
  candidate_key: string;
  role: 'standalone' | 'goal' | 'subtask';
  parent_candidate_key?: string | null;
  sort_order?: number;
  title: string;
  action?: string | null;
  important_note?: string | null;
  category?: string | null;
  category_code?: string | null;
  importance?: 'high' | 'medium' | 'low' | 'unknown' | null;
  importance_code?: 'high' | 'medium' | 'low' | 'unknown' | null;
  due_date?: string | null;
  due_at?: string | null;
  due_at_locked?: boolean;
  amount_minor?: number | null;
  currency_code?: string | null;
  billing_month?: string | null;
  payment_detected?: boolean;
  source_page_no?: number | null;
  source_page_nos?: number[] | null;
};

export type AnalysisTaskPlan = {
  title: string;
  document_type_code: string;
  document_importance_code: 'high' | 'medium' | 'low' | 'unknown';
  due_date?: string | null;
  due_at?: string | null;
  goal_candidate_key?: string | null;
};

export type AnalysisResult = {
  document_summary?: string | null;
  document_type?: string | null;
  document_language?: string | null;
  category?: string | null;
  importance?: 'high' | 'medium' | 'low' | 'unknown' | null;
  explanation_language?: import('../document/types').ExplanationLanguage;
  next_steps?: string[];
  cautions?: string[];
  warnings?: string[];
  task_plan?: AnalysisTaskPlan | null;
  candidates: AnalysisCandidate[];
};

export type AnalysisSessionResponse = {
  analysis_session_id: number | string;
  status: AnalysisSessionStatus;
  result?: AnalysisResult | null;
  error_code?: string | null;
  error_message?: string | null;
  expires_at?: string | null;
};
