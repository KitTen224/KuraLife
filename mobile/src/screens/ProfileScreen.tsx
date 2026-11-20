import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ApiError, api, userFacingError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Card, Field, LoadingState, PrimaryButton, StateMessage } from '../components/Ui';
import { colors, styles } from '../theme';
import { readPermission, requestPermission, syncDevice, type MobilePermissionStatus } from '../notifications/device';
import type { NotificationSettings } from '../api/contracts';
import { UI_LANGUAGES, type UiLanguagePreference } from '../localization/types';
import { useUiLanguage } from '../localization/UiLanguageContext';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

type ProfileNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Profile'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function ProfileScreen() {
  const navigation = useNavigation<ProfileNavigation>();
  const { token, user, updateProfile, signOut } = useAuth();
  const { t } = useUiLanguage();
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [languageBusy, setLanguageBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [languageError, setLanguageError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [languageSaved, setLanguageSaved] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>();
  const [permissionStatus, setPermissionStatus] = useState<MobilePermissionStatus>('undetermined');
  const [notificationBusy, setNotificationBusy] = useState(false);
  const [notificationError, setNotificationError] = useState<string>();
  const [notificationSaved, setNotificationSaved] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const result = await api.profile.get(token);
      setDisplayName(result.user.display_name || '');
      const [settings, permission] = await Promise.all([api.notifications.settings.get(token), readPermission()]);
      setNotificationSettings(settings.notification_settings);
      setPermissionStatus(permission.status);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setLoading(false);
    }
  }, [signOut, token]);

  useEffect(() => { void load(); }, [load]);

  const save = async () => {
    setBusy(true);
    setSaved(false);
    setError(undefined);
    try {
      await updateProfile({ display_name: displayName.trim() || null });
      setSaved(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setBusy(false);
    }
  };

  const saveLanguage = async (ui_language: UiLanguagePreference) => {
    if (!user || user.ui_language === ui_language || languageBusy) return;
    setLanguageBusy(true);
    setLanguageError(undefined);
    setLanguageSaved(false);
    try {
      await updateProfile({ ui_language });
      setLanguageSaved(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setLanguageError(userFacingError(reason));
    } finally {
      setLanguageBusy(false);
    }
  };

  const updateNotifications = async (enabled: boolean) => {
    if (!token || !notificationSettings) return;
    setNotificationBusy(true);
    setNotificationError(undefined);
    setNotificationSaved(false);
    try {
      const result = await api.notifications.settings.update(token, enabled);
      setNotificationSettings(result.notification_settings);
      if (enabled) {
        const permission = permissionStatus === 'undetermined' ? await requestPermission() : await readPermission();
        setPermissionStatus(permission.status);
        if (permission.status !== 'unavailable') {
          const sync = await syncDevice(token, permission);
          if (sync.tokenUnavailable) setNotificationError('App setting saved, but this device did not provide a native token.');
        }
      }
      setNotificationSaved(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setNotificationError(userFacingError(reason));
    } finally {
      setNotificationBusy(false);
    }
  };

  const permissionLabel = permissionStatus === 'granted' ? t('allowed') : permissionStatus === 'provisional' ? t('provisional') : permissionStatus === 'denied' ? t('denied') : permissionStatus === 'unavailable' ? t('unavailable') : t('undecided');
  const effectiveLabel = notificationSettings?.app_notification_enabled && (permissionStatus === 'granted' || permissionStatus === 'provisional') ? t('enabledFuture') : notificationSettings?.app_notification_enabled ? t('inactivePermission') : t('disabledApp');

  if (loading) return <LoadingState label={`${t('profile')}…`} />;

  const selectedLanguage = user?.ui_language ?? 'auto';
  const languageOption = (code: UiLanguagePreference, label: string, fullWidth = false) => {
    const selected = selectedLanguage === code;
    return <Pressable key={code} accessibilityRole="radio" accessibilityState={{ selected, disabled: languageBusy }} onPress={() => void saveLanguage(code)} disabled={languageBusy} style={{ backgroundColor: selected ? colors.canvas : colors.surface, borderColor: selected ? colors.primary : colors.line, borderRadius: 10, borderWidth: selected ? 2 : 1, flexGrow: 1, flexBasis: fullWidth ? '100%' : '42%', opacity: languageBusy && !selected ? 0.6 : 1, paddingHorizontal: 12, paddingVertical: 12 }}><Text style={{ color: colors.ink, fontWeight: selected ? '800' : '600' }}>{selected ? '✓  ' : ''}{label}</Text></Pressable>;
  };

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.title}>{t('profile')}</Text>
    {error ? <StateMessage message={error} actionLabel={t('retry')} onAction={() => void load()} /> : null}
    <Card><Text style={styles.label}>{t('account')}</Text><Text style={{ color: colors.ink }}>{user?.email}</Text><Text style={styles.muted}>{t('status')}: {user?.account_status}</Text></Card>
    <Card><Field label={t('displayName')} value={displayName} onChangeText={setDisplayName} autoCapitalize="words" /><PrimaryButton label={busy ? t('saving') : t('saveProfile')} onPress={() => void save()} disabled={busy} />{saved ? <Text style={{ color: colors.success }}>{t('profileSaved')}</Text> : null}</Card>
    <Card>
      <Text style={styles.label}>{t('language')}</Text>
      <Text style={styles.muted}>{t('languageHelp')}</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {languageOption('auto', t('languageAuto'), true)}
        {UI_LANGUAGES.map((language) => languageOption(language.code, language.label))}
      </View>
      {languageError ? <StateMessage message={languageError} actionLabel={t('retry')} onAction={() => void load()} /> : null}
      {languageSaved ? <Text style={{ color: colors.success, marginTop: 8 }}>{t('languageSaved')}</Text> : null}
    </Card>
    <Card><Text style={styles.label}>{t('notifications')}</Text><View style={{ gap: 8 }}><Text style={styles.muted}>{t('osPermission')}: {permissionLabel}</Text><Text style={styles.muted}>{t('schedule')}</Text><Text style={styles.muted}>{t('effective')}: {effectiveLabel}</Text><View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}><Text style={styles.label}>{t('appNotifications')}</Text><Switch accessibilityLabel={t('appNotifications')} value={notificationSettings?.app_notification_enabled ?? false} onValueChange={(value) => void updateNotifications(value)} disabled={notificationBusy || !notificationSettings} /></View><Text style={styles.muted}>{t('notificationDisclaimer')}</Text>{notificationError ? <StateMessage message={notificationError} actionLabel={t('retry')} onAction={() => void load()} /> : null}{notificationSaved ? <Text style={{ color: colors.success }}>{t('notificationSaved')}</Text> : null}</View></Card>
    <Card><Pressable accessibilityRole="button" onPress={() => navigation.navigate('UsagePolicy')} style={{ paddingVertical: 4 }}><Text style={{ color: colors.primary, fontWeight: '700' }}>{t('usagePolicy')}  ›</Text></Pressable></Card>
    <PrimaryButton label={t('logOut')} onPress={() => void signOut()} />
  </ScrollView>;
}
