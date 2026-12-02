import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ApiError, userFacingError } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { Field, PrimaryButton } from '../../components/Ui';
import { apiErrorDetails } from '../../utils/format';
import { colors, styles } from '../../theme';
import { useUiLanguage } from '../../localization/UiLanguageContext';

type AuthStackParamList = { Login: undefined; Register: undefined };

export function RegisterScreen() {
  const { t } = useUiLanguage();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (password.length < 12) {
      setError(t('passwordMinimum'));
      return;
    }
    if (password !== confirmation) {
      setError(t('passwordsMismatch'));
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await register(email.trim(), password, confirmation, displayName.trim());
    } catch (reason) {
      const detail = reason instanceof ApiError ? apiErrorDetails(reason.details) : undefined;
      setError(detail || userFacingError(reason));
    } finally {
      setBusy(false);
    }
  }

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}><ScrollView contentContainerStyle={[styles.content, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled"><Text style={styles.title}>{t('createAccountTitle')}</Text><Text style={styles.subtitle}>{t('createAccountSubtitle')}</Text><View style={styles.card}><Field label={t('email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" /><Field label={t('displayName')} value={displayName} onChangeText={setDisplayName} autoCapitalize="words" /><Field label={t('password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" /><Field label={t('confirmPassword')} value={confirmation} onChangeText={setConfirmation} secureTextEntry autoComplete="new-password" error={error} /><PrimaryButton label={busy ? t('creatingAccount') : t('createAccount')} onPress={() => void submit()} disabled={busy || !email || !password || !confirmation} /></View><Pressable accessibilityRole="button" onPress={() => navigation.navigate('Login')}><Text style={{ color: colors.primary, textAlign: 'center', fontWeight: '700' }}>{t('backToSignIn')}</Text></Pressable></ScrollView></KeyboardAvoidingView>;
}
