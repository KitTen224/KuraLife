import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ApiError, api, userFacingError } from '../api/client';
import type { Dashboard, PaymentRecord } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import type { RootStackParamList } from '../navigation/types';
import { Card, Field, LoadingState, PrimaryButton, SectionTitle, SecondaryButton, StateMessage } from '../components/Ui';
import { currentBillingMonth, formatDate, formatMoney } from '../utils/format';
import { colors, styles } from '../theme';

function PaymentRow({ payment, editing, title, dueAt, state, busy, onEdit, onDelete, onSave, onCancel, onTitleChange, onDueAtChange, onStateChange }: { payment: PaymentRecord; editing: boolean; title: string; dueAt: string; state: PaymentRecord['payment_state']; busy: boolean; onEdit: () => void; onDelete: () => void; onSave: () => void; onCancel: () => void; onTitleChange: (value: string) => void; onDueAtChange: (value: string) => void; onStateChange: (value: PaymentRecord['payment_state']) => void }) {
  if (editing) {
    return <View style={{ borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 10, gap: 8 }}><Field label="Payment title" value={title} onChangeText={onTitleChange} autoCapitalize="sentences" /><Field label="Due date" value={dueAt} onChangeText={onDueAtChange} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" /><Text style={styles.label}>State</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['unpaid', 'paid_by_user', 'unconfirmed'] as const).map((option) => <Pressable key={option} onPress={() => onStateChange(option)} style={{ borderColor: state === option ? colors.primary : colors.line, borderRadius: 8, borderWidth: 1, padding: 9 }}><Text style={{ color: state === option ? colors.primary : colors.muted, fontWeight: '600' }}>{option}</Text></Pressable>)}</View><PrimaryButton label={busy ? 'Saving…' : 'Save payment'} onPress={onSave} disabled={busy || !title.trim()} /><SecondaryButton label="Cancel" onPress={onCancel} disabled={busy} /></View>;
  }
  return <View style={{ borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 10, gap: 3 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{payment.record_title}</Text><Text style={styles.muted}>{formatMoney(payment.amount_minor, payment.currency_code)} · {payment.payment_state}</Text><Text style={styles.muted}>{payment.due_at ? `Due ${formatDate(payment.due_at)}` : 'Due date not confirmed'}</Text><View style={{ flexDirection: 'row', gap: 8 }}><SecondaryButton label="Edit" onPress={onEdit} /><SecondaryButton label="Delete" onPress={onDelete} /></View></View>;
}
export function DashboardScreen() {
  const { token, user, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { reset: resetDocumentFlow } = useDocumentFlow();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();
  const [editingId, setEditingId] = useState<number>();
  const [editingTitle, setEditingTitle] = useState('');
  const [editingDueAt, setEditingDueAt] = useState('');
  const [editingState, setEditingState] = useState<PaymentRecord['payment_state']>('unpaid');
  const [busyPaymentId, setBusyPaymentId] = useState<number>();
  const month = currentBillingMonth();

  const load = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(undefined);
    try {
      const [summary, paymentPage] = await Promise.all([api.dashboard.get(token, month), api.dashboard.payments(token, month)]);
      setDashboard(summary);
      setPayments(paymentPage.payment_records);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, signOut, token]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const beginEdit = (payment: PaymentRecord) => {
    setEditingId(payment.payment_record_id);
    setEditingTitle(payment.record_title);
    setEditingDueAt(payment.due_at || '');
    setEditingState(payment.payment_state);
  };

  const savePayment = async () => {
    if (!token || editingId === undefined) return;
    if (editingDueAt && !/^\d{4}-\d{2}-\d{2}$/.test(editingDueAt)) {
      setError('Payment due date must use YYYY-MM-DD.');
      return;
    }
    setBusyPaymentId(editingId);
    setError(undefined);
    try {
      await api.paymentRecords.update(token, editingId, { record_title: editingTitle.trim(), due_at: editingDueAt || null, payment_state: editingState, paid_at: editingState === 'paid_by_user' ? undefined : null });
      setEditingId(undefined);
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason));
    } finally {
      setBusyPaymentId(undefined);
    }
  };

  const performDelete = async (id: number) => {
    if (!token) return;
    setBusyPaymentId(id);
    setError(undefined);
    try {
      await api.paymentRecords.delete(token, id);
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason));
    } finally {
      setBusyPaymentId(undefined);
    }
  };

  const deletePayment = (payment: PaymentRecord) => Alert.alert('Delete payment record?', payment.record_title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { void performDelete(payment.payment_record_id); } }]);
  const startDocumentFlow = () => { resetDocumentFlow(); navigation.navigate('DocumentPreparation'); };

  if (loading && !dashboard) return <LoadingState label="Loading Dashboard…" />;
  if (error && !dashboard) return <ScrollView contentContainerStyle={styles.content}><StateMessage message={error} actionLabel="Retry" onAction={() => void load()} /></ScrollView>;
  if (!dashboard) return <ScrollView contentContainerStyle={styles.content}><StateMessage message="No Dashboard data yet." actionLabel="Retry" onAction={() => void load()} /></ScrollView>;

  const priority = dashboard.priority_summary;
  const previewTodos = [...dashboard.todo_preview.overdue, ...dashboard.todo_preview.upcoming].slice(0, 5);
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}><Text style={styles.title}>Home</Text><Text style={styles.subtitle}>{user?.display_name ? `Welcome, ${user.display_name}.` : 'Today’s response priorities.'}</Text>{error ? <Text style={styles.error}>{error}</Text> : null}<Card><SectionTitle>Read a document</SectionTitle><Text style={styles.muted}>Capture up to 10 pages, review them and try the local Mock AI flow. Nothing is uploaded to an AI provider.</Text><PrimaryButton label="Open camera" onPress={startDocumentFlow} /></Card><View style={{ flexDirection: 'row', gap: 10 }}><Card><Text style={styles.muted}>Overdue</Text><Text style={{ color: colors.danger, fontSize: 26, fontWeight: '800' }}>{priority.overdue_count}</Text></Card><Card><Text style={styles.muted}>Due soon</Text><Text style={{ color: colors.accent, fontSize: 26, fontWeight: '800' }}>{priority.due_soon_count}</Text></Card></View><Card><SectionTitle>ToDo preview</SectionTitle>{previewTodos.length === 0 ? <Text style={styles.muted}>No open ToDos.</Text> : previewTodos.map((todo) => <View key={todo.todo_id} style={{ borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 10, gap: 3 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{todo.title}</Text><Text style={styles.muted}>{todo.due_at ? `Due ${formatDate(todo.due_at)}` : 'Due date not confirmed'}</Text></View>)}</Card><Card><SectionTitle>Payment history · {month}</SectionTitle><Text style={styles.muted}>{dashboard.payment_summary.record_count} record(s). User-marked payments are not bank verification.</Text>{payments.length === 0 ? <Text style={styles.muted}>No Payment records for this month.</Text> : payments.map((payment) => <PaymentRow key={payment.payment_record_id} payment={payment} editing={editingId === payment.payment_record_id} title={editingTitle} dueAt={editingDueAt} state={editingState} busy={busyPaymentId === payment.payment_record_id} onEdit={() => beginEdit(payment)} onDelete={() => deletePayment(payment)} onSave={() => void savePayment()} onCancel={() => setEditingId(undefined)} onTitleChange={setEditingTitle} onDueAtChange={setEditingDueAt} onStateChange={setEditingState} />)}</Card><Card><SectionTitle>Payment totals</SectionTitle>{dashboard.payment_summary.totals_by_currency.length === 0 ? <Text style={styles.muted}>No confirmed amount totals.</Text> : dashboard.payment_summary.totals_by_currency.map((total) => <View key={total.currency_code} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={styles.muted}>{total.currency_code}</Text><Text style={{ color: colors.ink, fontWeight: '700' }}>{formatMoney(total.amount_minor, total.currency_code)}</Text></View>)}</Card></ScrollView>;
}
