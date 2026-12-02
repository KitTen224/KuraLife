import { maskEmailForDisplay } from './maskEmail';

describe('maskEmailForDisplay', () => {
  it('keeps the start and end of the local part and the full domain', () => {
    expect(maskEmailForDisplay('thuong@example.com')).toBe('th•••ng@example.com');
  });

  it('uses one visible character at each end for short local parts', () => {
    expect(maskEmailForDisplay('abc@example.com')).toBe('a•••c@example.com');
  });

  it('hides very short or malformed addresses', () => {
    expect(maskEmailForDisplay('ab@example.com')).toBe('••••@example.com');
    expect(maskEmailForDisplay('invalid')).toBe('••••');
    expect(maskEmailForDisplay(undefined)).toBe('');
  });
});
