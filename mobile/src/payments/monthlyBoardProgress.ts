import type { PaymentSchedule } from '../api/contracts';

export type MonthlyBoardProgress = {
  total: number;
  completed: number;
};

export function getMonthlyBoardProgress(schedules: PaymentSchedule[], month: string): MonthlyBoardProgress {
  const activeSchedules = schedules.filter((schedule) => month >= schedule.start_month && month <= schedule.end_month);
  const completed = activeSchedules.filter((schedule) =>
    schedule.payment_records.some((record) => record.billing_month === month && record.payment_state === 'paid_by_user'),
  ).length;

  return { total: activeSchedules.length, completed };
}
