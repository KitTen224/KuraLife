import { StyleSheet } from 'react-native';

export const colors = {
  ink: '#17212B',
  muted: '#64748B',
  surface: '#FFFFFF',
  canvas: '#F5F7FA',
  line: '#E2E8F0',
  primary: '#176B87',
  primaryDark: '#0F4C5C',
  accent: '#F0A202',
  danger: '#B42318',
  success: '#147D64',
  white: '#FFFFFF',
};

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 20, gap: 16 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 10 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  input: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 10, borderWidth: 1, color: colors.ink, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12 },
  button: { alignItems: 'center', backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 13 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  secondaryButton: { alignItems: 'center', borderColor: colors.primary, borderRadius: 10, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12 },
  secondaryButtonText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  secondaryButtonActive: { backgroundColor: colors.primary },
  secondaryButtonTextActive: { color: colors.white },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 14 },
});
