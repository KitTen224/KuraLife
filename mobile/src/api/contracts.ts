export type UserSummary = {
  user_id: number;
  email: string;
  display_name: string | null;
  account_status: string;
};

export type AuthPayload = {
  user: UserSummary;
  access_token: string;
  token_type: 'Bearer';
  expires_at: string;
};

export type Todo = {
  todo_id: number;
  title: string;
  action: string | null;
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
};

export type PaymentRecord = {
  payment_record_id: number;
  todo_id: number | null;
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
