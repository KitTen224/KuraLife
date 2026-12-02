import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ApiError, api, userFacingError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Card, Field, LoadingState, StateMessage } from '../components/Ui';
import { styles } from '../theme';
import { readPermission, requestPermission, syncDevice, type MobilePermissionStatus } from '../notifications/device';
import type { NotificationSettings } from '../api/contracts';
import { UI_LANGUAGES, type UiLanguagePreference } from '../localization/types';
import { useUiLanguage } from '../localization/UiLanguageContext';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';
import { maskEmailForDisplay } from '../utils/maskEmail';

const profileColors = {
  blue: '#1A73E8', blueDeep: '#0862D8', blueLight: '#EFF6FF', blueLine: '#E1EAF5',
  canvas: '#F3F8FE', ink: '#12213F', muted: '#526483', white: '#FFFFFF',
  danger: '#CF2734', dangerLight: '#FDE8EB', success: '#177F4A',
};

function profileInitials(name: string | null | undefined): string {
  const words = (name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'U';
  return `${Array.from(words[0] || '')[0] || ''}${words.length > 1 ? Array.from(words[words.length - 1] || '')[0] || '' : ''}`.toUpperCase();
}

function ProfileSaveButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [profileScreenStyles.saveButton, disabled && profileScreenStyles.disabledButton, pressed && !disabled && profileScreenStyles.pressedButton]}>
    <Text style={profileScreenStyles.saveButtonText}>{label}</Text>
  </Pressable>;
}

type ProfileNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Profile'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function ProfileScreen() {
  const navigation = useNavigation<ProfileNavigation>();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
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
          if (sync.tokenUnavailable) setNotificationError(t('nativeTokenUnavailable'));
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

  if (loading) return <><StatusBar style="dark" /><LoadingState label={`${t('profile')}…`} /></>;

  const selectedLanguage = user?.ui_language ?? 'auto';
  const permissionTone = permissionStatus === 'granted' || permissionStatus === 'provisional'
    ? profileScreenStyles.statusSuccess
    : permissionStatus === 'denied'
      ? profileScreenStyles.statusDanger
      : profileScreenStyles.statusNeutral;
  const languageOption = (code: UiLanguagePreference, label: string, fullWidth = false) => {
    const selected = selectedLanguage === code;
    return <Pressable key={code} accessibilityRole="radio" accessibilityState={{ selected, disabled: languageBusy }} onPress={() => void saveLanguage(code)} disabled={languageBusy} style={[profileScreenStyles.languageOption, fullWidth && profileScreenStyles.languageOptionFull, selected && profileScreenStyles.languageOptionSelected, languageBusy && !selected && profileScreenStyles.disabledButton]}><Text style={[profileScreenStyles.languageOptionText, selected && profileScreenStyles.languageOptionTextSelected]}>{selected ? '✓  ' : ''}{label}</Text></Pressable>;
  };

  return <>
    <StatusBar style={focused ? 'light' : 'dark'} />
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, profileScreenStyles.content, { paddingBottom: Math.max(32, insets.bottom + 16) }]}>
    <View style={[profileScreenStyles.header, { paddingTop: insets.top + 14 }]}>
      <View pointerEvents="none" style={profileScreenStyles.headerWaves}>
        <View style={profileScreenStyles.headerWaveBack} />
        <View style={profileScreenStyles.headerWaveFront} />
      </View>
      <View style={profileScreenStyles.headerTopRow}>
        <Text style={profileScreenStyles.headerEyebrow}>{t('profile')}</Text>
        <Text style={profileScreenStyles.accountStatus}>{user?.account_status || t('status')}</Text>
      </View>
      <View style={profileScreenStyles.identityRow}>
        <View style={profileScreenStyles.avatar}><Text style={profileScreenStyles.avatarText}>{profileInitials(displayName)}</Text></View>
        <View style={profileScreenStyles.identityCopy}>
          <Text style={profileScreenStyles.profileName} numberOfLines={1}>{displayName.trim() || t('account')}</Text>
          <Text style={profileScreenStyles.profileEmail} numberOfLines={1}>{maskEmailForDisplay(user?.email)}</Text>
        </View>
      </View>
    </View>
    {error ? <StateMessage message={error} actionLabel={t('retry')} onAction={() => void load()} /> : null}
    <Card>
      <View style={profileScreenStyles.sectionHeading}><Text style={profileScreenStyles.sectionMark}>A</Text><Text style={profileScreenStyles.sectionTitle}>{t('displayName')}</Text></View>
      <Field label={t('displayName')} value={displayName} onChangeText={setDisplayName} autoCapitalize="words" />
      <ProfileSaveButton label={busy ? t('saving') : t('saveProfile')} onPress={() => void save()} disabled={busy} />
      {saved ? <Text style={profileScreenStyles.successText}>{t('profileSaved')}</Text> : null}
    </Card>
    <Card>
      <View style={profileScreenStyles.sectionHeading}><Text style={profileScreenStyles.sectionMark}>文</Text><Text style={profileScreenStyles.sectionTitle}>{t('language')}</Text></View>
      <Text style={styles.muted}>{t('languageHelp')}</Text>
      <View accessibilityRole="radiogroup" style={profileScreenStyles.languageGrid}>
        {languageOption('auto', t('languageAuto'), true)}
        {UI_LANGUAGES.map((language) => languageOption(language.code, language.label))}
      </View>
      {languageError ? <StateMessage message={languageError} actionLabel={t('retry')} onAction={() => void load()} /> : null}
      {languageSaved ? <Text style={profileScreenStyles.successText}>{t('languageSaved')}</Text> : null}
    </Card>
    <Card>
      <View style={profileScreenStyles.sectionHeading}><Text style={profileScreenStyles.sectionMark}>◉</Text><Text style={profileScreenStyles.sectionTitle}>{t('notifications')}</Text></View>
      <View style={profileScreenStyles.settingRow}>
        <Text style={profileScreenStyles.settingLabel}>{t('osPermission')}</Text>
        <Text style={[profileScreenStyles.statusBadge, permissionTone]}>{permissionLabel}</Text>
      </View>
      <View style={profileScreenStyles.settingDetail}><Text style={styles.muted}>{t('schedule')}</Text></View>
      <View style={profileScreenStyles.settingDetail}><Text style={profileScreenStyles.settingLabel}>{t('effective')}</Text><Text style={styles.muted}>{effectiveLabel}</Text></View>
      <View style={profileScreenStyles.switchRow}>
        <View style={{ flex: 1, gap: 2 }}><Text style={profileScreenStyles.settingLabel}>{t('appNotifications')}</Text><Text style={styles.muted}>{t('notificationDisclaimer')}</Text></View>
        <Switch accessibilityLabel={t('appNotifications')} value={notificationSettings?.app_notification_enabled ?? false} onValueChange={(value) => void updateNotifications(value)} disabled={notificationBusy || !notificationSettings} trackColor={{ false: '#CDD7E3', true: profileColors.blue }} thumbColor={profileColors.white} />
      </View>
      {notificationError ? <StateMessage message={notificationError} actionLabel={t('retry')} onAction={() => void load()} /> : null}
      {notificationSaved ? <Text style={profileScreenStyles.successText}>{t('notificationSaved')}</Text> : null}
    </Card>
    <Card>
      <Pressable accessibilityRole="button" onPress={() => navigation.navigate('UsagePolicy')} style={profileScreenStyles.policyLink}>
        <View style={profileScreenStyles.policyCopy}><Text style={profileScreenStyles.sectionTitle}>{t('usagePolicy')}</Text><Text style={styles.muted}>›</Text></View>
        <Text style={profileScreenStyles.policyArrow}>›</Text>
      </Pressable>
    </Card>
    <Pressable accessibilityRole="button" onPress={() => void signOut()} style={profileScreenStyles.logoutButton}>
      <Text style={profileScreenStyles.logoutText}>{t('logOut')}</Text>
    </Pressable>
    </ScrollView>
  </>;
}

const profileScreenStyles = StyleSheet.create({
  content: { paddingTop: 20 },
  header: { backgroundColor: profileColors.blue, backgroundImage: 'linear-gradient(120deg, #0862D8 0%, #1A73E8 58%, #43A5F7 100%)', marginHorizontal: -20, marginTop: -20, minHeight: 218, overflow: 'hidden', paddingBottom: 52, paddingHorizontal: 20, position: 'relative' },
  headerWaves: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  headerWaveBack: { backgroundColor: '#8FC9FF', borderRadius: 999, bottom: -54, height: 116, left: '-24%', position: 'absolute', transform: [{ rotate: '-8deg' }], width: '146%' },
  headerWaveFront: { backgroundColor: profileColors.canvas, borderRadius: 999, bottom: -100, height: 130, position: 'absolute', right: '-20%', transform: [{ rotate: '6deg' }], width: '132%' },
  headerTopRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  headerEyebrow: { color: 'rgba(255,255,255,0.86)', fontSize: 14, fontWeight: '700' },
  accountStatus: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 999, color: profileColors.white, fontSize: 11, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5 },
  identityRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  avatar: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.20)', borderColor: 'rgba(255,255,255,0.55)', borderRadius: 30, borderWidth: 1, height: 58, justifyContent: 'center', width: 58 },
  avatarText: { color: profileColors.white, fontSize: 20, fontWeight: '800' },
  identityCopy: { flex: 1, gap: 3, minWidth: 0 },
  profileName: { color: profileColors.white, fontSize: 20, fontWeight: '700' },
  profileEmail: { color: 'rgba(255,255,255,0.9)', fontSize: 13 },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  sectionMark: { alignItems: 'center', backgroundColor: profileColors.blueLight, borderRadius: 9, color: profileColors.blue, fontSize: 13, fontWeight: '800', overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 5, textAlign: 'center' },
  sectionTitle: { color: profileColors.ink, flex: 1, fontSize: 16, fontWeight: '700' },
  saveButton: { alignItems: 'center', backgroundColor: profileColors.blue, borderRadius: 11, justifyContent: 'center', minHeight: 46, paddingHorizontal: 16 },
  saveButtonText: { color: profileColors.white, fontSize: 14, fontWeight: '700' },
  disabledButton: { opacity: 0.5 },
  pressedButton: { opacity: 0.78 },
  successText: { color: profileColors.success, fontSize: 13, fontWeight: '600' },
  languageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  languageOption: { backgroundColor: profileColors.white, borderColor: profileColors.blueLine, borderRadius: 10, borderWidth: 1, flexBasis: '42%', flexGrow: 1, justifyContent: 'center', minHeight: 46, paddingHorizontal: 12, paddingVertical: 10 },
  languageOptionFull: { flexBasis: '100%' },
  languageOptionSelected: { backgroundColor: profileColors.blueLight, borderColor: profileColors.blue, borderWidth: 1.5 },
  languageOptionText: { color: profileColors.ink, fontSize: 13, fontWeight: '600' },
  languageOptionTextSelected: { color: profileColors.blueDeep, fontWeight: '700' },
  settingRow: { alignItems: 'center', borderBottomColor: profileColors.blueLine, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 10 },
  settingLabel: { color: profileColors.ink, fontSize: 14, fontWeight: '600' },
  statusBadge: { borderRadius: 999, fontSize: 12, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5 },
  statusSuccess: { backgroundColor: '#E7F6EE', color: profileColors.success },
  statusDanger: { backgroundColor: profileColors.dangerLight, color: profileColors.danger },
  statusNeutral: { backgroundColor: '#EDF2F8', color: profileColors.muted },
  settingDetail: { gap: 3 },
  switchRow: { alignItems: 'center', borderTopColor: profileColors.blueLine, borderTopWidth: 1, flexDirection: 'row', gap: 10, justifyContent: 'space-between', paddingTop: 10 },
  policyLink: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 44 },
  policyCopy: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  policyArrow: { color: profileColors.blue, fontSize: 24, fontWeight: '500' },
  logoutButton: { alignItems: 'center', backgroundColor: profileColors.dangerLight, borderColor: '#F6C9CE', borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 46 },
  logoutText: { color: profileColors.danger, fontSize: 14, fontWeight: '700' },
});
