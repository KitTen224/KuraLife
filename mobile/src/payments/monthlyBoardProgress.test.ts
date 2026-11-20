import type { PaymentSchedule } from '../api/contracts';
import { getMonthlyBoardProgress } from './monthlyBoardProgress';

const schedule = (overrides: Partial<PaymentSchedule> = {}): PaymentSchedule => ({
  payment_schedule_id: 1,
  schedule_title: 'Utility bill',
  category_code: 'utility',
  payment_method: 'bank_transfer',
  start_month: '2026-11',
  end_month: '2027-04',
  payment_records: [],
  created_at: '',
  updated_at: '',
  ...overrides,
});

const record = (billingMonth: string, paymentState: 'unpaid' | 'paid_by_user' | 'unconfirmed') => ({
  payment_record_id: billingMonth === '2026-11' ? 1 : 2,
  todo_id: null,
  payment_schedule_id: 1,
  record_title: 'Utility bill',
  category_code: 'utility',
  billing_month: billingMonth,
  issued_at: null,
  due_at: null,
  paid_at: null,
  payment_state: paymentState,
  amount_minor: null,
  currency_code: null,
  created_at: '',
  updated_at: '',
});

describe('getMonthlyBoardProgress', () => {
  it('counts only plans active in the requested month', () => {
    const schedules = [
      schedule({ payment_records: [record('2026-11', 'paid_by_user')] }),
      schedule({ payment_schedule_id: 2, start_month: '2026-12', end_month: '2027-03' }),
      schedule({ payment_schedule_id: 3, start_month: '2026-04', end_month: '2026-10' }),
    ];

    expect(getMonthlyBoardProgress(schedules, '2026-11')).toEqual({ total: 1, completed: 1 });
  });

  it('counts a monthly item complete only when its record is marked paid by the user', () => {
    const schedules = [
      schedule({ payment_records: [record('2026-11', 'unpaid')] }),
      schedule({ payment_schedule_id: 2, payment_records: [record('2026-10', 'paid_by_user')] }),
      schedule({ payment_schedule_id: 3, payment_records: [record('2026-11', 'unconfirmed')] }),
    ];

    expect(getMonthlyBoardProgress(schedules, '2026-11')).toEqual({ total: 3, completed: 0 });
  });

  it('returns zero progress when no plan covers the month', () => {
    expect(getMonthlyBoardProgress([schedule({ end_month: '2026-10' })], '2026-11')).toEqual({ total: 0, completed: 0 });
  });
});
