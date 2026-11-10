import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ApiError, api, userFacingError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Card, Field, LoadingState, PrimaryButton, StateMessage } from '../components/Ui';
import { colors, styles } from '../theme';

export function ProfileScreen() {
  const { token, user, updateProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const result = await api.profile.get(token);
      setDisplayName(result.user.display_name || '');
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

  if (loading) return <LoadingState label="Loading Profile…" />;

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}><Text style={styles.title}>Profile</Text>{error ? <StateMessage message={error} actionLabel="Retry" onAction={() => void load()} /> : null}<Card><Text style={styles.label}>Account</Text><Text style={{ color: colors.ink }}>{user?.email}</Text><Text style={styles.muted}>Status: {user?.account_status}</Text></Card><Card><Field label="Display name (optional)" value={displayName} onChangeText={setDisplayName} autoCapitalize="words" /><PrimaryButton label={busy ? 'Saving…' : 'Save profile'} onPress={() => void save()} disabled={busy} />{saved ? <Text style={{ color: colors.success }}>Profile saved.</Text> : null}</Card><Card><Text style={styles.label}>Notifications</Text><Text style={styles.muted}>Notification settings are deferred to Stage 7. No push success is shown here.</Text></Card><PrimaryButton label="Log out" onPress={() => void signOut()} /></ScrollView>;
}
