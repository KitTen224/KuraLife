import { translate } from './messages';
import { UI_LANGUAGES } from './types';

describe('localized Profile and usage-policy copy', () => {
  it.each(UI_LANGUAGES)('has policy draft copy for %s', ({ code }) => {
    expect(translate(code, 'policyTitle')).toBeTruthy();
    expect(translate(code, 'draft')).toBeTruthy();
    expect(translate(code, 'policyIntro')).toBeTruthy();
  });

  it('keeps Japanese UI code distinct from the AI explanation code', () => {
    expect(UI_LANGUAGES.map((language) => language.code)).toEqual(['ja', 'vi', 'my', 'ne', 'id', 'km']);
    expect(UI_LANGUAGES.some((language) => (language.code as string) === 'ja_simple')).toBe(false);
  });
});
