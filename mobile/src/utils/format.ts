export function formatDate(value: string | null): string {
  if (!value) return 'Date not confirmed';
  return value;
}

export function formatMoney(amountMinor: number | null, currency: string | null): string {
  if (amountMinor === null || !currency) return 'Amount not confirmed';
  const fractionDigits = currency === 'JPY' ? 0 : 2;
  const divisor = 10 ** fractionDigits;
  return `${currency} ${(amountMinor / divisor).toLocaleString(undefined, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}`;
}

export function currentBillingMonth(): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit' }).formatToParts(new Date());
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  return `${year}-${month}`;
}

export function apiErrorDetails(details: Record<string, string[]>): string | undefined {
  const first = Object.values(details)[0]?.[0];
  return first;
}
