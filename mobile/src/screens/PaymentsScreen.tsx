import { useCallback, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { ApiError, api, userFacingError } from '../api/client';
import type { PaymentRecord, PaymentSchedule } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import type { MainTabParamList } from '../navigation/types';
import { Card, Field, LoadingState, PrimaryButton, SectionTitle, SecondaryButton, StateMessage } from '../components/Ui';
import { getRecurringSuggestionPrefill, getRecurringSuggestions } from '../payments/recurringSuggestions';
import { getMonthlyBoardProgress } from '../payments/monthlyBoardProgress';
import { colors, styles } from '../theme';

type Props = BottomTabScreenProps<MainTabParamList, 'Payments'>;
type CategoryOption = { code: string; label: string };
type MethodOption = { code: PaymentSchedule['payment_method']; label: string };

const CATEGORIES: CategoryOption[] = [
  { code: 'administrative', label: 'Government / admin' },
  { code: 'insurance', label: 'Insurance' },
  { code: 'tax', label: 'Tax' },
  { code: 'housing', label: 'Housing / rent' },
  { code: 'utility', label: 'Utilities' },
  { code: 'school', label: 'Education' },
  { code: 'unknown', label: 'Other / unknown' },
];
const METHODS: MethodOption[] = [
  { code: 'convenience_store', label: 'Convenience store' },
  { code: 'bank_transfer', label: 'Bank transfer' },
  { code: 'automatic_card', label: 'Automatic card payment' },
  { code: 'other', label: 'Other' },
];

function currentMonth(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function addMonths(value: string, offset: number): string {
  const [year = 0, month = 1] = value.split('-').map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(value: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!match) return value;
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)));
}

function categoryLabel(code: string): string {
  return CATEGORIES.find((item) => item.code === code)?.label || 'Other / unknown';
}

function methodLabel(code: PaymentSchedule['payment_method']): string {
  return METHODS.find((item) => item.code === code)?.label || 'Other';
}

function recordedLabel(record: PaymentRecord): string {
  return record.paid_at ? `Marked paid ${record.paid_at.slice(0, 10)}` : 'Marked paid';
}

function ChoiceGroup<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Array<{ code: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((option) => {
          const selected = value === option.code;
          return (
            <Pressable
              key={option.code}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.code)}
              style={{ backgroundColor: selected ? '#E7F2F5' : colors.surface, borderColor: selected ? colors.primary : colors.line, borderRadius: 10, borderWidth: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 9 }}
            >
              <Text style={{ color: selected ? colors.primaryDark : colors.ink, fontWeight: selected ? '700' : '500' }}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PaymentsScreen(_props: Props) {
  const { token, signOut } = useAuth();
  const month = useMemo(currentMonth, []);
  const [schedules, setSchedules] = useState<PaymentSchedule[]>([]);
  const [records, setRecords] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<number>();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryOption>(CATEGORIES[0]!);
  const [method, setMethod] = useState<MethodOption>(METHODS[1]!);
  const [startMonth, setStartMonth] = useState(month);
  const [endMonth, setEndMonth] = useState(addMonths(month, 5));
  const [sourcePaymentRecordId, setSourcePaymentRecordId] = useState<number>();
  const [formError, setFormError] = useState<string>();
  const [busyKey, setBusyKey] = useState<string>();
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState<{ current: number; total: number }>();
  const months = useMemo(() => Array.from({ length: 6 }, (_, index) => addMonths(month, index)), [month]);

  const load = useCallback(async (refresh = false) => {
    if (!token) return;
    if (refresh) setRefreshing(true); else setLoading(true);
    setError(undefined);
    try {
      const [scheduleResult, recordResult] = await Promise.all([
        api.paymentSchedules.list(token),
        api.paymentRecords.listAll(token),
      ]);
      setSchedules(scheduleResult.payment_schedules);
      setRecords(recordResult.payment_records);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [signOut, token]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const progress = getMonthlyBoardProgress(schedules, month);
  const history = records
    .filter((record) => record.payment_state === 'paid_by_user')
    .sort((a, b) => (b.paid_at || b.billing_month || '').localeCompare(a.paid_at || a.billing_month || ''));
  const suggestions = useMemo(() => getRecurringSuggestions(records), [records]);

  const closeEditor = () => {
    if (busyKey === 'save-plan') return;
    setEditorOpen(false);
    setEditingScheduleId(undefined);
    setSourcePaymentRecordId(undefined);
    setFormError(undefined);
  };

  const openNewPlan = () => {
    setEditingScheduleId(undefined);
    setTitle('');
    setCategory(CATEGORIES[0]!);
    setMethod(METHODS[1]!);
    setStartMonth(month);
    setEndMonth(addMonths(month, 5));
    setSourcePaymentRecordId(undefined);
    setFormError(undefined);
    setEditorOpen(true);
  };

  const editPlan = (schedule: PaymentSchedule) => {
    setEditingScheduleId(schedule.payment_schedule_id);
    setTitle(schedule.schedule_title);
    setCategory(CATEGORIES.find((item) => item.code === schedule.category_code) || CATEGORIES[CATEGORIES.length - 1]!);
    setMethod(METHODS.find((item) => item.code === schedule.payment_method) || METHODS[METHODS.length - 1]!);
    setStartMonth(schedule.start_month);
    setEndMonth(schedule.end_month);
    setSourcePaymentRecordId(undefined);
    setFormError(undefined);
    setEditorOpen(true);
  };

  const selectSuggestion = (record: PaymentRecord) => {
    const prefill = getRecurringSuggestionPrefill(record, months.length);
    setEditingScheduleId(undefined);
    setTitle(prefill.title);
    setCategory(CATEGORIES.find((option) => option.code === prefill.categoryCode) || CATEGORIES[CATEGORIES.length - 1]!);
    setMethod(METHODS[1]!);
    setStartMonth(prefill.startMonth);
    setEndMonth(prefill.endMonth);
    setSourcePaymentRecordId(prefill.paymentRecordId);
    setFormError(undefined);
    setEditorOpen(true);
  };

  const savePlan = async () => {
    if (!token) return;
    if (!title.trim()) { setFormError('Give this payment plan a name.'); return; }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startMonth) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) { setFormError('Months must use YYYY-MM.'); return; }
    if (endMonth < startMonth) { setFormError('End month must not be earlier than start month.'); return; }

    setBusyKey('save-plan');
    setFormError(undefined);
    setError(undefined);
    try {
      const body = { schedule_title: title.trim(), category_code: category.code, payment_method: method.code, start_month: startMonth, end_month: endMonth };
      if (editingScheduleId !== undefined) {
        await api.paymentSchedules.update(token, editingScheduleId, body);
      } else {
        const result = await api.paymentSchedules.create(token, body);
        const sourceRecordId = sourcePaymentRecordId;
        if (sourceRecordId !== undefined) {
          try {
            await api.paymentRecords.update(token, sourceRecordId, { payment_schedule_id: result.payment_schedule.payment_schedule_id });
          } catch (reason) {
            setEditorOpen(false);
            await load(true);
            setError(`Payment plan saved, but the original payment could not be linked. Refresh and check the plan. No retry was attempted. ${userFacingError(reason)}`);
            return;
          }
        }
      }
      setEditorOpen(false);
      setEditingScheduleId(undefined);
      setSourcePaymentRecordId(undefined);
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setFormError(userFacingError(reason));
    } finally {
      setBusyKey(undefined);
    }
  };

  const toggleMonth = async (schedule: PaymentSchedule, targetMonth: string) => {
    if (!token || targetMonth < schedule.start_month || targetMonth > schedule.end_month) return;
    const record = schedule.payment_records.find((item) => item.billing_month === targetMonth);
    const key = `${schedule.payment_schedule_id}:${targetMonth}`;
    setBusyKey(key);
    setError(undefined);
    try {
      if (record?.payment_state === 'paid_by_user') {
        await api.paymentRecords.update(token, record.payment_record_id, { payment_state: 'unpaid', paid_at: null });
      } else if (record) {
        await api.paymentRecords.update(token, record.payment_record_id, { payment_state: 'paid_by_user' });
      } else {
        await api.paymentRecords.create(token, {
          record_title: schedule.schedule_title,
          category_code: schedule.category_code,
          billing_month: targetMonth,
          payment_state: 'paid_by_user',
          payment_schedule_id: schedule.payment_schedule_id,
        });
      }
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setBusyKey(undefined);
    }
  };

  const confirmDeletePlan = (schedule: PaymentSchedule) => Alert.alert(
    'Delete this payment plan?',
    `${schedule.schedule_title} will be removed from the monthly board. Existing payment history will remain.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete plan', style: 'destructive', onPress: () => { void (async () => {
        if (!token) return;
        setBusyKey(`delete-plan:${schedule.payment_schedule_id}`);
        setError(undefined);
        try {
          await api.paymentSchedules.delete(token, schedule.payment_schedule_id);
          await load(true);
        } catch (reason) {
          if (reason instanceof ApiError && reason.status === 401) await signOut();
          else setError(userFacingError(reason));
        } finally {
          setBusyKey(undefined);
        }
      })(); } },
    ],
  );

  const performDeleteHistoryRecord = async (record: PaymentRecord) => {
    if (!token) return;
    setBusyKey(`delete-record:${record.payment_record_id}`);
    setError(undefined);
    try {
      await api.paymentRecords.delete(token, record.payment_record_id);
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setBusyKey(undefined);
    }
  };

  const confirmDeleteHistoryRecord = (record: PaymentRecord) => Alert.alert(
    'Delete this history record?',
    `“${record.record_title}” will be removed. Its payment plan and any linked ToDo will remain.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete record', style: 'destructive', onPress: () => { void performDeleteHistoryRecord(record); } },
    ],
  );

  const performDeleteAllHistory = async (historySnapshot: PaymentRecord[]) => {
    if (!token || historySnapshot.length === 0) return;
    setBusyKey('delete-all-history');
    setError(undefined);
    setBulkDeleteProgress({ current: 0, total: historySnapshot.length });
    let deleted = 0;
    try {
      for (const record of historySnapshot) {
        await api.paymentRecords.delete(token, record.payment_record_id);
        deleted += 1;
        setBulkDeleteProgress({ current: deleted, total: historySnapshot.length });
      }
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        await signOut();
      } else {
        await load(true);
        setError(`Deleted ${deleted} of ${historySnapshot.length} history records. The remaining records are shown below; retry when ready. ${userFacingError(reason)}`);
      }
    } finally {
      setBulkDeleteProgress(undefined);
      setBusyKey(undefined);
    }
  };

  const confirmDeleteAllHistory = () => Alert.alert(
    'Delete all payment history?',
    `Delete ${history.length} completed payment records? Payment plans and linked ToDos will remain. The checked month for a plan record will become unchecked.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: () => { void performDeleteAllHistory(history); } },
    ],
  );

  if (loading && schedules.length === 0 && records.length === 0) return <LoadingState label="Loading Bills…" />;
  if (error && schedules.length === 0 && records.length === 0) return <ScrollView contentContainerStyle={styles.content}><StateMessage message={error} actionLabel="Retry" onAction={() => void load()} /></ScrollView>;

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      >
        <View style={{ gap: 4 }}>
          <Text style={styles.title}>Bills</Text>
          <Text style={styles.subtitle}>Track payment plans month by month. A check is your record, not bank verification.</Text>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Card>
          <SectionTitle>{formatMonth(month)} progress</SectionTitle>
          {progress.total === 0
            ? <Text style={styles.muted}>No payment plans are active this month.</Text>
            : <>
              <Text style={{ color: colors.ink, fontSize: 28, fontWeight: '800' }}>{progress.completed} / {progress.total}</Text>
              <Text style={styles.muted}>payment plans marked paid this month</Text>
            </>}
        </Card>

        <Card>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, gap: 3 }}>
              <SectionTitle>Monthly board</SectionTitle>
              <Text style={styles.muted}>Check a month to record it as paid.</Text>
            </View>
            <SecondaryButton label="Add plan" onPress={openNewPlan} disabled={Boolean(busyKey)} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ gap: 8, minWidth: 790 }}>
              <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
                <Text style={{ color: colors.muted, fontSize: 12, width: 220 }}>Payment plan</Text>
                {months.map((item) => <Text key={item} style={{ color: colors.muted, fontSize: 12, textAlign: 'center', width: 82 }}>{formatMonth(item)}</Text>)}
              </View>
              {schedules.length === 0
                ? <Text style={styles.muted}>No payment plans yet. Add one to start tracking.</Text>
                : schedules.map((schedule) => (
                  <View key={schedule.payment_schedule_id} style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
                    <View style={{ gap: 5, width: 220 }}>
                      <Text style={{ color: colors.ink, fontWeight: '700' }}>{schedule.schedule_title}</Text>
                      <Text style={styles.muted}>{categoryLabel(schedule.category_code)} · {methodLabel(schedule.payment_method)}</Text>
                      <Text style={styles.muted}>{formatMonth(schedule.start_month)} – {formatMonth(schedule.end_month)}</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <SecondaryButton label="Edit" onPress={() => editPlan(schedule)} disabled={Boolean(busyKey)} />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Delete ${schedule.schedule_title} plan`}
                          accessibilityState={{ disabled: Boolean(busyKey) }}
                          disabled={Boolean(busyKey)}
                          onPress={() => confirmDeletePlan(schedule)}
                          style={{ alignItems: 'center', borderColor: '#F0C8C4', borderRadius: 10, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 }}
                        >
                          <Text style={{ color: colors.danger, fontWeight: '700' }}>Delete</Text>
                        </Pressable>
                      </View>
                    </View>
                    {months.map((item) => {
                      const active = item >= schedule.start_month && item <= schedule.end_month;
                      const record = schedule.payment_records.find((payment) => payment.billing_month === item);
                      const checked = record?.payment_state === 'paid_by_user';
                      const busy = busyKey === `${schedule.payment_schedule_id}:${item}`;
                      return (
                        <Pressable
                          key={item}
                          accessibilityRole="checkbox"
                          accessibilityLabel={`${schedule.schedule_title}, ${formatMonth(item)}`}
                          accessibilityState={{ checked, disabled: !active || busy }}
                          disabled={!active || busy}
                          onPress={() => void toggleMonth(schedule, item)}
                          style={{ alignItems: 'center', backgroundColor: active ? (checked ? '#E4F5EF' : colors.surface) : colors.canvas, borderColor: checked ? colors.success : colors.line, borderRadius: 10, borderWidth: 1, height: 58, justifyContent: 'center', width: 82 }}
                        >
                          <Text style={{ color: checked ? colors.success : colors.muted, fontSize: 22, fontWeight: '800' }}>{active ? (checked ? '✓' : '○') : '—'}</Text>
                          {checked ? <Text style={{ color: colors.muted, fontSize: 8 }}>{record?.paid_at?.slice(0, 10) || ''}</Text> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
            </View>
          </ScrollView>
        </Card>

        <Card>
          <SectionTitle>Suggested recurring plans</SectionTitle>
          <Text style={styles.muted}>Unlinked payments can pre-fill a plan. Nothing is created until you save it.</Text>
          {suggestions.length === 0
            ? <Text style={styles.muted}>No unlinked payments.</Text>
            : suggestions.slice(0, 8).map((record) => (
              <View key={record.payment_record_id} style={{ borderTopColor: colors.line, borderTopWidth: 1, gap: 6, paddingTop: 10 }}>
                <Text style={{ color: colors.ink, fontWeight: '700' }}>{record.record_title}</Text>
                <Text style={styles.muted}>{record.billing_month ? formatMonth(record.billing_month) : 'Month unknown'} · {categoryLabel(record.category_code)}</Text>
                <SecondaryButton label="Use for recurring plan" onPress={() => selectSuggestion(record)} disabled={Boolean(busyKey)} />
              </View>
            ))}
        </Card>

        <Card>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, gap: 3 }}>
              <SectionTitle>Payment history</SectionTitle>
              <Text style={styles.muted}>Payments you marked as paid.</Text>
            </View>
            {history.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete all ${history.length} payment history records`}
                accessibilityState={{ disabled: Boolean(busyKey) }}
                disabled={Boolean(busyKey)}
                onPress={confirmDeleteAllHistory}
                style={{ alignItems: 'center', borderColor: '#F0C8C4', borderRadius: 10, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 }}
              >
                <Text style={{ color: colors.danger, fontWeight: '700' }}>{bulkDeleteProgress ? `Deleting ${bulkDeleteProgress.current}/${bulkDeleteProgress.total}…` : 'Delete all'}</Text>
              </Pressable>
            ) : null}
          </View>
          {history.length === 0
            ? <Text style={styles.muted}>No completed payment records yet.</Text>
            : history.map((record) => (
              <View key={record.payment_record_id} style={{ alignItems: 'center', borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', gap: 12, justifyContent: 'space-between', paddingTop: 10 }}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ color: colors.ink, fontWeight: '700' }}>{record.record_title}</Text>
                  <Text style={styles.muted}>{record.billing_month ? formatMonth(record.billing_month) : 'Month unknown'} · {recordedLabel(record)}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${record.record_title} payment history record`}
                  accessibilityState={{ disabled: Boolean(busyKey) }}
                  disabled={Boolean(busyKey)}
                  onPress={() => confirmDeleteHistoryRecord(record)}
                  style={{ alignItems: 'center', borderColor: '#F0C8C4', borderRadius: 10, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 }}
                >
                  <Text style={{ color: colors.danger, fontWeight: '700' }}>{busyKey === `delete-record:${record.payment_record_id}` ? 'Deleting…' : 'Delete'}</Text>
                </Pressable>
              </View>
            ))}
        </Card>
      </ScrollView>

      <Modal visible={editorOpen} transparent animationType="slide" onRequestClose={closeEditor}>
        <View style={{ backgroundColor: 'rgba(23,33,43,0.40)', flex: 1, justifyContent: 'flex-end' }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%' }} contentContainerStyle={{ gap: 16, padding: 20, paddingBottom: 32 }}>
              <View style={{ gap: 4 }}>
                <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '800' }}>{editingScheduleId === undefined ? 'Add payment plan' : 'Edit payment plan'}</Text>
                <Text style={styles.muted}>{editingScheduleId === undefined ? 'Choose what to track and for which months.' : 'Changes apply to this plan. Saved payment history remains.'}</Text>
              </View>
              <Field label="Plan name" value={title} onChangeText={setTitle} placeholder="e.g. Apartment rent" autoCapitalize="sentences" error={formError} />
              <ChoiceGroup label="Type" value={category.code} options={CATEGORIES} onChange={(code) => setCategory(CATEGORIES.find((item) => item.code === code) || CATEGORIES[0]!)} />
              <ChoiceGroup label="Payment method" value={method.code} options={METHODS} onChange={(code) => setMethod(METHODS.find((item) => item.code === code) || METHODS[0]!)} />
              <Field label="Start month" value={startMonth} onChangeText={setStartMonth} placeholder="YYYY-MM" keyboardType="numbers-and-punctuation" />
              <Field label="Expected end month" value={endMonth} onChangeText={setEndMonth} placeholder="YYYY-MM" keyboardType="numbers-and-punctuation" />
              <PrimaryButton label={busyKey === 'save-plan' ? 'Saving…' : editingScheduleId === undefined ? 'Save payment plan' : 'Save changes'} onPress={() => void savePlan()} disabled={busyKey === 'save-plan'} />
              <SecondaryButton label="Cancel" onPress={closeEditor} disabled={busyKey === 'save-plan'} />
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}
