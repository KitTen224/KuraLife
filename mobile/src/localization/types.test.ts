import { resolveUiLanguage } from './types';

describe('resolveUiLanguage', () => {
  it.each(['ja', 'vi', 'my', 'ne', 'id', 'km'] as const)('uses manual preference %s', (language) => {
    expect(resolveUiLanguage(language, ['vi'])).toBe(language);
  });

  it('uses the first supported device language in preference order', () => {
    expect(resolveUiLanguage('auto', ['en-US', 'vi-VN', 'ja-JP'])).toBe('vi');
  });

  it('falls back to Japanese when device languages are unsupported', () => {
    expect(resolveUiLanguage('auto', ['en-US', null])).toBe('ja');
  });
});
