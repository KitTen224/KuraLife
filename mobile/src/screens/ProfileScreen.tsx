import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { ApiError, api, userFacingError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Card, Field, LoadingState, PrimaryButton, StateMessage } from '../components/Ui';
import { colors, styles } from '../theme';
import { readPermission, requestPermission, syncDevice, type MobilePermissionStatus } from '../notifications/device';
import type { NotificationSettings } from '../api/contracts';

export function ProfileScreen() {
  const { token, user, updateProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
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
      await updateProfile(displayName.trim() || null);
      setSaved(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setBusy(false);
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

  const permissionLabel = permissionStatus === 'granted' ? 'Allowed' : permissionStatus === 'provisional' ? 'Allowed provisionally' : permissionStatus === 'denied' ? 'Not allowed' : permissionStatus === 'unavailable' ? 'Unavailable on this device' : 'Not decided';
  const effectiveLabel = notificationSettings?.app_notification_enabled && (permissionStatus === 'granted' || permissionStatus === 'provisional') ? 'Enabled for future reminders' : notificationSettings?.app_notification_enabled ? 'Not active until OS permission and a device token are available' : 'Disabled by app setting';

  if (loading) return <LoadingState label="Loading Profile…" />;

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}><Text style={styles.title}>Profile</Text>{error ? <StateMessage message={error} actionLabel="Retry" onAction={() => void load()} /> : null}<Card><Text style={styles.label}>Account</Text><Text style={{ color: colors.ink }}>{user?.email}</Text><Text style={styles.muted}>Status: {user?.account_status}</Text></Card><Card><Field label="Display name (optional)" value={displayName} onChangeText={setDisplayName} autoCapitalize="words" /><PrimaryButton label={busy ? 'Saving…' : 'Save profile'} onPress={() => void save()} disabled={busy} />{saved ? <Text style={{ color: colors.success }}>Profile saved.</Text> : null}</Card><Card><Text style={styles.label}>Notifications</Text><View style={{ gap: 8 }}><Text style={styles.muted}>OS permission: {permissionLabel}</Text><Text style={styles.muted}>Schedule: 3 days and 1 day before due date at 09:00 JST</Text><Text style={styles.muted}>Effective state: {effectiveLabel}</Text><View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}><Text style={styles.label}>App notifications</Text><Switch accessibilityLabel="App notifications" value={notificationSettings?.app_notification_enabled ?? false} onValueChange={(value) => void updateNotifications(value)} disabled={notificationBusy || !notificationSettings} /></View><Text style={styles.muted}>This setting does not confirm that a notification reached the device.</Text>{notificationError ? <StateMessage message={notificationError} actionLabel="Retry" onAction={() => void load()} /> : null}{notificationSaved ? <Text style={{ color: colors.success }}>Notification setting saved.</Text> : null}</View></Card><PrimaryButton label="Log out" onPress={() => void signOut()} /></ScrollView>;
}
