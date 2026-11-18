import type { PaymentRecord } from '../api/contracts';

export type RecurringSuggestionPrefill = {
  title: string;
  categoryCode: string;
  startMonth: string;
  endMonth: string;
  paymentRecordId: number;
};

function addMonths(value: string, offset: number): string {
  const [year = 0, month = 1] = value.split('-').map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getRecurringSuggestions(records: PaymentRecord[]): PaymentRecord[] {
  return records.filter((record) => record.payment_schedule_id === null);
}

export function getRecurringSuggestionPrefill(record: PaymentRecord, visibleMonthCount = 6): RecurringSuggestionPrefill {
  const startMonth = record.billing_month || '';
  return {
    title: record.record_title,
    categoryCode: record.category_code,
    startMonth,
    endMonth: startMonth ? addMonths(startMonth, Math.max(visibleMonthCount - 1, 0)) : '',
    paymentRecordId: record.payment_record_id,
  };
}
