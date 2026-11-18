import type { PaymentRecord } from '../api/contracts';
import { getRecurringSuggestionPrefill, getRecurringSuggestions } from './recurringSuggestions';

const record = (overrides: Partial<PaymentRecord> = {}): PaymentRecord => ({
  payment_record_id: 1,
  todo_id: null,
  payment_schedule_id: null,
  record_title: 'Apartment rent',
  category_code: 'housing',
  billing_month: '2026-04',
  issued_at: null,
  due_at: null,
  paid_at: null,
  payment_state: 'unpaid',
  amount_minor: 80000,
  currency_code: 'JPY',
  created_at: '2026-04-01T00:00:00Z',
  updated_at: '2026-04-01T00:00:00Z',
  ...overrides,
});

describe('recurring payment suggestions', () => {
  it('only returns records without a schedule link', () => {
    expect(getRecurringSuggestions([record(), record({ payment_record_id: 2, payment_schedule_id: 9 })]).map((item) => item.payment_record_id)).toEqual([1]);
  });

  it('prefills the record fields and six visible months', () => {
    expect(getRecurringSuggestionPrefill(record())).toEqual({
      title: 'Apartment rent',
      categoryCode: 'housing',
      startMonth: '2026-04',
      endMonth: '2026-09',
      paymentRecordId: 1,
    });
  });

  it('does not invent a month when the source record has none', () => {
    expect(getRecurringSuggestionPrefill(record({ billing_month: null }))).toMatchObject({ startMonth: '', endMonth: '' });
  });
});
