import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { ApiError, api, userFacingError } from '../api/client';
import type { PaymentRecord, PaymentSchedule } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import type { MainTabParamList } from '../navigation/types';
import { Card, Field, LoadingState, PrimaryButton, SectionTitle, SecondaryButton, StateMessage } from '../components/Ui';
import { getRecurringSuggestionPrefill, getRecurringSuggestions } from '../payments/recurringSuggestions';
import { colors, styles } from '../theme';

type Props = BottomTabScreenProps<MainTabParamList, 'Payments'>;
type CategoryOption = { code: string; label: string; apiCode: string };
type MethodOption = { code: PaymentSchedule['payment_method']; label: string };

const CATEGORIES: CategoryOption[] = [
  { code: 'housing', label: 'Housing / rent', apiCode: 'housing' },
  { code: 'electricity', label: 'Electricity', apiCode: 'utility' },
  { code: 'water', label: 'Water', apiCode: 'utility' },
  { code: 'gas', label: 'Gas', apiCode: 'utility' },
  { code: 'internet', label: 'Internet', apiCode: 'utility' },
  { code: 'insurance', label: 'Insurance', apiCode: 'insurance' },
  { code: 'school', label: 'Education', apiCode: 'school' },
  { code: 'other', label: 'Other', apiCode: 'unknown' },
];
const METHODS: MethodOption[] = [
  { code: 'convenience_store', label: 'Convenience store' },
  { code: 'bank_transfer', label: 'Bank transfer' },
  { code: 'automatic_card', label: 'Automatic card payment' },
  { code: 'other', label: 'Other' },
];
const DEFAULT_CATEGORY = CATEGORIES[0]!;
const DEFAULT_METHOD = METHODS[1]!;

function currentMonth(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function addMonths(value: string, offset: number): string {
  const [year = 0, month = 1] = value.split('-').map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function categoryLabel(code: string): string {
  if (code === 'utility') return 'Utilities';
  return CATEGORIES.find((item) => item.apiCode === code)?.label || 'Other';
}

function methodLabel(code: PaymentSchedule['payment_method']): string {
  return METHODS.find((item) => item.code === code)?.label || 'Other';
}

function inRange(month: string, schedule: PaymentSchedule): boolean {
  return month >= schedule.start_month && month <= schedule.end_month;
}

function recordFor(schedule: PaymentSchedule, month: string): PaymentRecord | undefined {
  return schedule.payment_records.find((record) => record.billing_month === month);
}

function recordedLabel(record: PaymentRecord): string {
  return record.paid_at ? `Recorded ${record.paid_at.slice(0, 10)}` : 'Recorded';
}

export function PaymentsScreen(_props: Props) {
  const { token, signOut } = useAuth();
  const month = useMemo(currentMonth, []);
  const [schedules, setSchedules] = useState<PaymentSchedule[]>([]);
  const [history, setHistory] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryOption>(DEFAULT_CATEGORY);
  const [method, setMethod] = useState<MethodOption>(DEFAULT_METHOD);
  const [startMonth, setStartMonth] = useState(month);
  const [endMonth, setEndMonth] = useState(addMonths(month, 5));
  const [sourcePaymentRecordId, setSourcePaymentRecordId] = useState<number>();
  const [formError, setFormError] = useState<string>();
  const [busyKey, setBusyKey] = useState<string>();
  const months = useMemo(() => Array.from({ length: 6 }, (_, index) => addMonths(month, index)), [month]);

  const load = useCallback(async (refresh = false) => {
    if (!token) return;
    if (refresh) setRefreshing(true); else setLoading(true);
    setError(undefined);
    try {
      const [scheduleResult, historyResult] = await Promise.all([api.paymentSchedules.list(token), api.paymentRecords.list(token)]);
      setSchedules(scheduleResult.payment_schedules);
      setHistory(historyResult.payment_records);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [signOut, token]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const activeCount = schedules.reduce((sum, schedule) => sum + months.filter((item) => inRange(item, schedule)).length, 0);
  const completedCount = schedules.reduce((sum, schedule) => sum + months.filter((item) => inRange(item, schedule) && recordFor(schedule, item)?.payment_state === 'paid_by_user').length, 0);
  const suggestions = useMemo(() => getRecurringSuggestions(history), [history]);

  const selectSuggestion = (record: PaymentRecord) => {
    const prefill = getRecurringSuggestionPrefill(record, months.length);
    const matchingCategory = CATEGORIES.find((option) => option.apiCode === prefill.categoryCode) || CATEGORIES[CATEGORIES.length - 1]!;
    setTitle(prefill.title);
    setCategory(matchingCategory);
    setStartMonth(prefill.startMonth);
    setEndMonth(prefill.endMonth);
    setSourcePaymentRecordId(prefill.paymentRecordId);
    setFormOpen(true);
    setFormError(undefined);
  };

  const addSchedule = async () => {
    if (!token) return;
    if (!title.trim()) { setFormError('Give this payment plan a name.'); return; }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startMonth) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) { setFormError('Months must use YYYY-MM.'); return; }
    if (endMonth < startMonth) { setFormError('End month must not be earlier than start month.'); return; }
    setBusyKey('create');
    setFormError(undefined);
    try {
      const result = await api.paymentSchedules.create(token, { schedule_title: title.trim(), category_code: category.apiCode, payment_method: method.code, start_month: startMonth, end_month: endMonth });
      const sourceRecordId = sourcePaymentRecordId;
      setSourcePaymentRecordId(undefined);
      if (sourceRecordId !== undefined) {
        try {
          await api.paymentRecords.update(token, sourceRecordId, { payment_schedule_id: result.payment_schedule.payment_schedule_id });
        } catch (reason) {
          await load(true);
          setFormOpen(false);
          setError(`Payment plan saved, but the original payment could not be linked. Refresh and check the plan. No retry was attempted. ${userFacingError(reason)}`);
          return;
        }
      }
      setTitle(''); setFormOpen(false); await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setFormError(userFacingError(reason));
    } finally { setBusyKey(undefined); }
  };

  const toggleMonth = async (schedule: PaymentSchedule, targetMonth: string) => {
    if (!token || !inRange(targetMonth, schedule)) return;
    const record = recordFor(schedule, targetMonth);
    const key = `${schedule.payment_schedule_id}:${targetMonth}`;
    setBusyKey(key); setError(undefined);
    try {
      if (record?.payment_state === 'paid_by_user') {
        await api.paymentRecords.update(token, record.payment_record_id, { payment_state: 'unpaid', paid_at: null });
      } else if (record) {
        await api.paymentRecords.update(token, record.payment_record_id, { payment_state: 'paid_by_user' });
      } else {
        await api.paymentRecords.create(token, { record_title: schedule.schedule_title, category_code: schedule.category_code, billing_month: targetMonth, payment_state: 'paid_by_user', payment_schedule_id: schedule.payment_schedule_id });
      }
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally { setBusyKey(undefined); }
  };

  const removeSchedule = (schedule: PaymentSchedule) => Alert.alert('Remove payment plan?', schedule.schedule_title, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => { void (async () => {
      if (!token) return;
      setBusyKey(`delete:${schedule.payment_schedule_id}`); setError(undefined);
      try { await api.paymentSchedules.delete(token, schedule.payment_schedule_id); await load(true); }
      catch (reason) { if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason)); }
      finally { setBusyKey(undefined); }
    })(); } },
  ]);

  if (loading && schedules.length === 0) return <LoadingState label="Loading Bills…" />;
  if (error && schedules.length === 0) return <ScrollView contentContainerStyle={styles.content}><StateMessage message={error} actionLabel="Retry" onAction={() => void load()} /></ScrollView>;

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}>
    <Text style={styles.title}>Bills</Text>
    <Text style={styles.subtitle}>Track recurring payments by month. A check records your confirmation; it is not bank verification.</Text>
    {error ? <Text style={styles.error}>{error}</Text> : null}
    <Card><SectionTitle>Payment history</SectionTitle><Text style={styles.muted}>Recent user-recorded payment completions. History remains available when a plan is removed.</Text>{history.filter((record) => record.payment_state === 'paid_by_user').slice(0, 8).map((record) => <View key={record.payment_record_id} style={{ borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{record.record_title}</Text><Text style={styles.muted}>{record.billing_month || 'Month unknown'} · {recordedLabel(record)}</Text></View>)}{history.every((record) => record.payment_state !== 'paid_by_user') ? <Text style={styles.muted}>No payment history yet.</Text> : null}</Card>
    <Card><SectionTitle>Suggested recurring plans</SectionTitle><Text style={styles.muted}>Choose a saved payment to pre-fill the existing plan form. Nothing is saved until you press Save.</Text>{suggestions.length === 0 ? <Text style={styles.muted}>No unlinked payments.</Text> : suggestions.slice(0, 8).map((record) => <View key={record.payment_record_id} style={{ borderTopColor: colors.line, borderTopWidth: 1, paddingTop: 8 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{record.record_title}</Text><Text style={styles.muted}>{record.billing_month || 'Month unknown'} · {categoryLabel(record.category_code)}</Text><SecondaryButton label="Use for recurring plan" onPress={() => selectSuggestion(record)} /></View>)}</Card>
    <Card><SectionTitle>Progress</SectionTitle><Text style={{ color: colors.ink, fontSize: 28, fontWeight: '800' }}>{completedCount} / {activeCount}</Text><Text style={styles.muted}>payment months marked complete in the visible six-month range</Text></Card>
    <PrimaryButton label={formOpen ? 'Close add payment plan' : 'Add payment plan'} onPress={() => { setFormOpen((open) => { if (open) setSourcePaymentRecordId(undefined); return !open; }); setFormError(undefined); }} />
    {formOpen ? <Card><SectionTitle>New payment plan</SectionTitle><Field label="Plan name" value={title} onChangeText={setTitle} placeholder="e.g. Apartment rent" autoCapitalize="sentences" error={formError} /><Text style={styles.label}>Category</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{CATEGORIES.map((option) => <Pressable key={option.code} accessibilityRole="radio" accessibilityState={{ selected: category.code === option.code }} onPress={() => setCategory(option)} style={{ borderColor: category.code === option.code ? colors.primary : colors.line, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 9 }}><Text style={{ color: category.code === option.code ? colors.primary : colors.ink, fontWeight: '600' }}>{option.label}</Text></Pressable>)}</View><Text style={styles.label}>Payment method</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{METHODS.map((option) => <Pressable key={option.code} accessibilityRole="radio" accessibilityState={{ selected: method.code === option.code }} onPress={() => setMethod(option)} style={{ borderColor: method.code === option.code ? colors.primary : colors.line, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 9 }}><Text style={{ color: method.code === option.code ? colors.primary : colors.ink, fontWeight: '600' }}>{option.label}</Text></Pressable>)}</View><Field label="Start month" value={startMonth} onChangeText={setStartMonth} placeholder="YYYY-MM" keyboardType="numbers-and-punctuation" /><Field label="Expected end month" value={endMonth} onChangeText={setEndMonth} placeholder="YYYY-MM" keyboardType="numbers-and-punctuation" /><PrimaryButton label={busyKey === 'create' ? 'Saving…' : 'Save payment plan'} onPress={() => void addSchedule()} disabled={busyKey === 'create'} /></Card> : null}
    <Card><SectionTitle>Monthly board</SectionTitle><ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={{ gap: 8, minWidth: 690 }}><View style={{ flexDirection: 'row', gap: 6 }}><Text style={{ color: colors.muted, fontSize: 12, width: 150 }}>Payment plan</Text>{months.map((item) => <Text key={item} style={{ color: colors.muted, fontSize: 12, textAlign: 'center', width: 82 }}>{item}</Text>)}</View>{schedules.length === 0 ? <Text style={styles.muted}>No payment plans yet.</Text> : schedules.map((schedule) => <View key={schedule.payment_schedule_id} style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}><View style={{ width: 150 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{schedule.schedule_title}</Text><Text style={styles.muted}>{categoryLabel(schedule.category_code)} · {methodLabel(schedule.payment_method)}</Text></View>{months.map((item) => { const active = inRange(item, schedule); const record = recordFor(schedule, item); const checked = record?.payment_state === 'paid_by_user'; const busy = busyKey === `${schedule.payment_schedule_id}:${item}`; return <Pressable key={item} accessibilityRole="checkbox" accessibilityLabel={`${schedule.schedule_title} ${item}`} accessibilityState={{ checked, disabled: !active || busy }} disabled={!active || busy} onPress={() => void toggleMonth(schedule, item)} style={{ alignItems: 'center', backgroundColor: active ? (checked ? '#E4F5EF' : colors.surface) : colors.canvas, borderColor: checked ? colors.success : colors.line, borderRadius: 10, borderWidth: 1, height: 58, justifyContent: 'center', width: 82 }}><Text style={{ color: checked ? colors.success : colors.muted, fontSize: 22, fontWeight: '800' }}>{active ? (checked ? '✓' : '○') : '—'}</Text>{checked ? <Text style={{ color: colors.muted, fontSize: 8 }}>{record ? recordedLabel(record).replace('Recorded ', '') : ''}</Text> : null}</Pressable>; })}</View>)}</View></ScrollView></Card>
    <Card><SectionTitle>Manage plans</SectionTitle>{schedules.length === 0 ? <Text style={styles.muted}>Plans you add will appear here.</Text> : schedules.map((schedule) => <View key={schedule.payment_schedule_id} style={{ alignItems: 'center', borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', gap: 10, paddingVertical: 10 }}><View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{schedule.schedule_title}</Text><Text style={styles.muted}>{schedule.start_month} to {schedule.end_month}</Text></View><SecondaryButton label={busyKey === `delete:${schedule.payment_schedule_id}` ? 'Removing…' : 'Remove'} onPress={() => removeSchedule(schedule)} disabled={Boolean(busyKey)} /></View>)}</Card>
    <Text style={styles.muted}>Mock AI mode is active for document testing. Bills plans and payment history are saved through the backend API.</Text>
  </ScrollView>;
}
