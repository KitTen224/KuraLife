import { ActivityIndicator, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, styles } from '../theme';

export function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, disabled && { opacity: 0.5 }]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export function SecondaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.secondaryButton, disabled && { opacity: 0.5 }]}><Text style={styles.secondaryButtonText}>{label}</Text></Pressable>;
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return <View style={{ gap: 6 }}><Text style={styles.label}>{label}</Text><TextInput {...props} accessibilityLabel={label} autoCapitalize="none" placeholderTextColor={colors.muted} style={styles.input} /><>{error ? <Text style={styles.error}>{error}</Text> : null}</></View>;
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return <View style={{ alignItems: 'center', gap: 12, justifyContent: 'center', padding: 32 }}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>{label}</Text></View>;
}

export function StateMessage({ message, actionLabel, onAction }: { message: string; actionLabel?: string; onAction?: () => void }) {
  return <View style={[styles.card, { alignItems: 'center' }]}><Text style={[styles.subtitle, { textAlign: 'center' }]}>{message}</Text>{actionLabel && onAction ? <SecondaryButton label={actionLabel} onPress={onAction} /> : null}</View>;
}

export function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>{children}</Text>;
}
