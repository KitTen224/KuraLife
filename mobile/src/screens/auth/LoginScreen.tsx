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

export function LoginScreen() {
  const { t } = useUiLanguage();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(undefined);
    try {
      await signIn(email.trim(), password);
    } catch (reason) {
      const detail = reason instanceof ApiError ? apiErrorDetails(reason.details) : undefined;
      setError(detail || userFacingError(reason));
    } finally {
      setBusy(false);
    }
  }

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}><ScrollView contentContainerStyle={[styles.content, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled"><Text style={styles.title}>KuraLife</Text><Text style={styles.subtitle}>{t('signInSubtitle')}</Text><View style={styles.card}><Field label={t('email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" /><Field label={t('password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" error={error} /><PrimaryButton label={busy ? t('signingIn') : t('signIn')} onPress={() => void submit()} disabled={busy || !email || !password} /></View><Pressable accessibilityRole="button" onPress={() => navigation.navigate('Register')}><Text style={{ color: colors.primary, textAlign: 'center', fontWeight: '700' }}>{t('createAccount')}</Text></Pressable></ScrollView></KeyboardAvoidingView>;
}
