import { currentBillingMonth, formatDate, formatMoney } from './format';

describe('format helpers', () => {
  it('keeps date-only values date-only', () => {
    expect(formatDate('2026-11-10')).toBe('2026-11-10');
    expect(formatDate(null)).toBe('Date not confirmed');
  });

  it('does not mix currency display precision', () => {
    expect(formatMoney(1200, 'JPY')).toContain('JPY 1,200');
    expect(formatMoney(1200, 'USD')).toContain('USD 12.00');
  });

  it('returns a Tokyo billing month shape', () => {
    expect(currentBillingMonth()).toMatch(/^\d{4}-\d{2}$/);
  });
});
