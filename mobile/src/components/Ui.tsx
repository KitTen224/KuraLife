import { ActivityIndicator, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, styles } from '../theme';

export function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, disabled && { opacity: 0.5 }]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export function SecondaryButton({ label, onPress, disabled = false, active = false }: { label: string; onPress: () => void; disabled?: boolean; active?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.secondaryButton, active && styles.secondaryButtonActive, disabled && { opacity: 0.5 }]}><Text style={[styles.secondaryButtonText, active && styles.secondaryButtonTextActive]}>{label}</Text></Pressable>;
}

export function IconButton({ icon, accessibilityLabel, accessibilityHint, onPress, disabled = false }: { icon: string; accessibilityLabel: string; accessibilityHint?: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[{ alignItems: 'center', borderColor: colors.primary, borderRadius: 10, borderWidth: 1, justifyContent: 'center', minHeight: 44, minWidth: 44, paddingHorizontal: 10 }, disabled && { opacity: 0.5 }]}><Text style={{ color: colors.primary, fontSize: 22, fontWeight: '800' }}>{icon}</Text></Pressable>;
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
