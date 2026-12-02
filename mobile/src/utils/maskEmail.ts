/** Masks the email local part for display while leaving the domain visible. */
export function maskEmailForDisplay(email: string | null | undefined): string {
  if (!email) return '';

  const atIndex = email.lastIndexOf('@');
  if (atIndex < 1 || atIndex === email.length - 1) return '••••';

  const localPart = Array.from(email.slice(0, atIndex));
  const domain = email.slice(atIndex + 1);
  if (localPart.length < 3) return `••••@${domain}`;

  const visibleCount = localPart.length >= 5 ? 2 : 1;
  const visibleStart = localPart.slice(0, visibleCount).join('');
  const visibleEnd = localPart.slice(-visibleCount).join('');
  return `${visibleStart}•••${visibleEnd}@${domain}`;
}
