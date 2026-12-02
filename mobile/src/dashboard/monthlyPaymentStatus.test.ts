import { formatBillingMonth, getMonthlyPaymentStatus } from './monthlyPaymentStatus';

describe('formatBillingMonth', () => {
  it('formats the API billing month as a readable month and year', () => {
    expect(formatBillingMonth('2026-11')).toBe('November 2026');
  });

  it('keeps an unrecognized billing month visible without guessing', () => {
    expect(formatBillingMonth('unknown')).toBe('unknown');
  });
});

describe('getMonthlyPaymentStatus', () => {
  it('does not treat a month with no records as fully paid', () => {
    expect(getMonthlyPaymentStatus(0, 0)).toEqual({
      status: 'none',
      title: 'No payment records this month',
      detail: 'Add a payment in Bills to track its status here.',
    });
  });

  it('reports all recorded payments as user-marked paid', () => {
    expect(getMonthlyPaymentStatus(2, 2)).toEqual({
      status: 'paid',
      title: 'All payments marked paid',
      detail: '2 of 2 payment records are marked paid by you. This is not bank verification.',
    });
  });

  it('reports payment records that are not marked paid', () => {
    expect(getMonthlyPaymentStatus(3, 1)).toEqual({
      status: 'attention',
      title: 'Payments still need attention',
      detail: '2 of 3 payment records are not marked paid. Status is based on your records, not bank verification.',
    });
  });

  it('does not report completion when summary counts are inconsistent', () => {
    expect(getMonthlyPaymentStatus(1, 5)).toEqual({
      status: 'unavailable',
      title: 'Payment status unavailable',
      detail: 'Refresh Home to check the latest payment status.',
    });
    expect(getMonthlyPaymentStatus(2, -1).title).toBe('Payment status unavailable');
    expect(getMonthlyPaymentStatus(1.5, 1).title).toBe('Payment status unavailable');
  });
});
