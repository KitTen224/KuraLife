export type MonthlyPaymentStatus = {
  title: string;
  detail: string;
};

export function formatBillingMonth(billingMonth: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(billingMonth);
  if (!match) return billingMonth;

  const year = Number(match[1]);
  const month = Number(match[2]);
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, 1)));
}

export function getMonthlyPaymentStatus(recordCount: number, paidByUserCount: number): MonthlyPaymentStatus {
  if (!Number.isInteger(recordCount) || !Number.isInteger(paidByUserCount) || recordCount < 0 || paidByUserCount < 0 || paidByUserCount > recordCount) {
    return {
      title: 'Payment status unavailable',
      detail: 'Refresh Home to check the latest payment status.',
    };
  }

  if (recordCount <= 0) {
    return {
      title: 'No payment records this month',
      detail: 'Add a payment in Bills to track its status here.',
    };
  }

  if (paidByUserCount === recordCount) {
    return {
      title: 'All payments marked paid',
      detail: `${paidByUserCount} of ${recordCount} payment records are marked paid by you. This is not bank verification.`,
    };
  }

  return {
    title: 'Payments still need attention',
    detail: `${recordCount - paidByUserCount} of ${recordCount} payment records are not marked paid. Status is based on your records, not bank verification.`,
  };
}
