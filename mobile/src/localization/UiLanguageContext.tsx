import { AppState } from 'react-native';
import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useAuth } from '../auth/AuthContext';
import { resolveUiLanguage, type UiLanguage } from './types';
import { translate, type MessageKey } from './messages';

type UiLanguageContextValue = { language: UiLanguage; t: (key: MessageKey, values?: Record<string, string | number>) => string };
const UiLanguageContext = createContext<UiLanguageContextValue | null>(null);

export function UiLanguageProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const [deviceCodes, setDeviceCodes] = useState<string[]>(() => getLocales().map((locale) => locale.languageCode).filter((code): code is string => Boolean(code)));
  const refreshDeviceLanguages = useCallback(() => {
    setDeviceCodes(getLocales().map((locale) => locale.languageCode).filter((code): code is string => Boolean(code)));
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshDeviceLanguages();
    });
    return () => subscription.remove();
  }, [refreshDeviceLanguages]);

  const language = resolveUiLanguage(user?.ui_language, deviceCodes);
  const value = useMemo(() => ({ language, t: (key: MessageKey, values?: Record<string, string | number>) => translate(language, key, values) }), [language]);
  return <UiLanguageContext.Provider value={value}>{children}</UiLanguageContext.Provider>;
}

export function useUiLanguage(): UiLanguageContextValue {
  const value = useContext(UiLanguageContext);
  if (!value) throw new Error('useUiLanguage must be used inside UiLanguageProvider');
  return value;
}
