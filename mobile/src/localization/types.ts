export const UI_LANGUAGES = [
  { code: 'ja', label: '日本語' },
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'my', label: 'မြန်မာ' },
  { code: 'ne', label: 'नेपाली' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'km', label: 'ភាសាខ្មែរ' },
] as const;

export type UiLanguage = (typeof UI_LANGUAGES)[number]['code'];
export type UiLanguagePreference = UiLanguage | 'auto';

export function resolveUiLanguage(preference: UiLanguagePreference | null | undefined, deviceLanguageCodes: readonly (string | null | undefined)[]): UiLanguage {
  if (preference && preference !== 'auto') return preference;
  for (const code of deviceLanguageCodes) {
    const normalized = code?.toLowerCase().split('-')[0];
    const supported = UI_LANGUAGES.find((language) => language.code === normalized);
    if (supported) return supported.code;
  }
  return 'ja';
}
