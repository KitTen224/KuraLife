import { useCallback, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { ApiError, api, userFacingError } from '../api/client';
import type { PaymentRecord, PaymentSchedule } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import type { MainTabParamList } from '../navigation/types';
import { Card, Field, LoadingState, SectionTitle, StateMessage } from '../components/Ui';
import { getRecurringSuggestionPrefill, getRecurringSuggestions } from '../payments/recurringSuggestions';
import { getMonthlyBoardProgress } from '../payments/monthlyBoardProgress';
import { colors, styles } from '../theme';
import { useUiLanguage } from '../localization/UiLanguageContext';
import type { MessageKey } from '../localization/messages';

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

const billUiColors = {
  blue: '#1A73E8', blueDeep: '#0862D8', blueLight: '#EFF6FF', blueLine: '#E1EAF5',
  canvas: '#F3F8FE', ink: '#12213F', muted: '#526483', white: '#FFFFFF',
  danger: '#CF2734', dangerLight: '#FDE8EB', success: '#177F4A',
};

function currentMonth(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function addMonths(value: string, offset: number): string {
  const [year = 0, month = 1] = value.split('-').map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(value: string, language: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!match) return value;
  return new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)));
}

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

function categoryLabel(code: string, t: Translate): string {
  const key: MessageKey = code === 'administrative' ? 'categoryAdmin' : code === 'insurance' ? 'categoryInsurance' : code === 'tax' ? 'categoryTax' : code === 'housing' ? 'categoryHousing' : code === 'utility' ? 'categoryUtility' : code === 'school' ? 'categorySchool' : 'categoryOther';
  return t(key);
}

function methodLabel(code: PaymentSchedule['payment_method'], t: Translate): string {
  const key: MessageKey = code === 'convenience_store' ? 'methodConvenienceStore' : code === 'bank_transfer' ? 'methodBankTransfer' : code === 'automatic_card' ? 'methodAutomaticCard' : 'methodOther';
  return t(key);
}

function recordedLabel(record: PaymentRecord, t: Translate): string {
  return record.paid_at ? t('markedPaidDate', { date: record.paid_at.slice(0, 10) }) : t('markedPaid');
}

type PaymentActionIcon = 'add' | 'edit' | 'delete' | 'close';

function PaymentActionGlyph({ icon, color }: { icon: PaymentActionIcon; color: string }) {
  if (icon === 'add' || icon === 'close') {
    return <Text style={{ color, fontSize: icon === 'add' ? 21 : 22, fontWeight: '600', lineHeight: 22 }}>{icon === 'add' ? '+' : '×'}</Text>;
  }
  if (icon === 'edit') {
    return <View style={paymentsScreenStyles.glyphCanvas}>
      <View style={[paymentsScreenStyles.pencilBody, { backgroundColor: color }]} />
      <View style={[paymentsScreenStyles.pencilTip, { borderTopColor: color }]} />
    </View>;
  }
  return <View style={paymentsScreenStyles.glyphCanvas}>
    <View style={[paymentsScreenStyles.binHandle, { backgroundColor: color }]} />
    <View style={[paymentsScreenStyles.binLid, { backgroundColor: color }]} />
    <View style={[paymentsScreenStyles.binBody, { borderColor: color }]}>
      <View style={[paymentsScreenStyles.binLine, { backgroundColor: color }]} />
      <View style={[paymentsScreenStyles.binLine, { backgroundColor: color }]} />
    </View>
  </View>;
}

function PaymentActionButton({ icon, label, accessibilityLabel, onPress, disabled = false, danger = false, primary = false, iconOnly = false }: {
  icon: PaymentActionIcon;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
  primary?: boolean;
  iconOnly?: boolean;
}) {
  const color = primary ? billUiColors.white : danger ? billUiColors.danger : billUiColors.blue;
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled }}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [
      paymentsScreenStyles.actionButton,
      primary && paymentsScreenStyles.actionButtonPrimary,
      danger && paymentsScreenStyles.actionButtonDanger,
      iconOnly && paymentsScreenStyles.actionButtonIconOnly,
      disabled && paymentsScreenStyles.actionButtonDisabled,
      pressed && !disabled && paymentsScreenStyles.actionButtonPressed,
    ]}
  >
    <PaymentActionGlyph icon={icon} color={color} />
    {!iconOnly ? <Text style={[paymentsScreenStyles.actionCaption, primary && paymentsScreenStyles.actionCaptionPrimary, danger && paymentsScreenStyles.actionCaptionDanger]}>{label}</Text> : null}
  </Pressable>;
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
              style={[paymentsScreenStyles.choiceOption, selected && paymentsScreenStyles.choiceOptionSelected]}
            >
              <Text style={[paymentsScreenStyles.choiceOptionText, selected && paymentsScreenStyles.choiceOptionTextSelected]}>{selected ? '✓  ' : ''}{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PaymentsScreen(_props: Props) {
  const { language, t } = useUiLanguage();
  const { token, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { width: viewportWidth } = useWindowDimensions();
  const useCompactBoard = viewportWidth < 600;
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
  const [dismissedSuggestionIds, setDismissedSuggestionIds] = useState<Set<number>>(() => new Set());
  const months = useMemo(() => Array.from({ length: 6 }, (_, index) => addMonths(month, index)), [month]);
  const displayMonth = (value: string) => formatMonth(value, language);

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
  const visibleSuggestions = suggestions.filter((record) => !dismissedSuggestionIds.has(record.payment_record_id));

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
    if (!title.trim()) { setFormError(t('planNameRequired')); return; }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startMonth) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) { setFormError(t('monthFormatError')); return; }
    if (endMonth < startMonth) { setFormError(t('endMonthEarlier')); return; }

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
            setError(t('planLinkPartial', { error: userFacingError(reason) }));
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
    t('deletePlanTitle'),
    t('deletePlanBody', { title: schedule.schedule_title }),
    [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deletePlanAction'), style: 'destructive', onPress: () => { void (async () => {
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
    t('deleteHistoryTitle'),
    t('deleteHistoryBody', { title: record.record_title }),
    [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deleteHistoryAction'), style: 'destructive', onPress: () => { void performDeleteHistoryRecord(record); } },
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
        setError(t('bulkDeletePartial', { deleted, total: historySnapshot.length, error: userFacingError(reason) }));
      }
    } finally {
      setBulkDeleteProgress(undefined);
      setBusyKey(undefined);
    }
  };

  const confirmDeleteAllHistory = () => Alert.alert(
    t('deleteAllHistoryTitle'),
    t('deleteAllHistoryBody', { count: history.length }),
    [
      { text: t('cancel'), style: 'cancel' },
      { text: t('deleteAllAction'), style: 'destructive', onPress: () => { void performDeleteAllHistory(history); } },
    ],
  );

  if (loading && schedules.length === 0 && records.length === 0) return <><StatusBar style="dark" /><LoadingState label={t('loadingBills')} /></>;
  if (error && schedules.length === 0 && records.length === 0) return <><StatusBar style="dark" /><ScrollView contentContainerStyle={styles.content}><StateMessage message={error} actionLabel={t('retry')} onAction={() => void load()} /></ScrollView></>;

  return (
    <>
      <StatusBar style={focused ? 'light' : 'dark'} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, paymentsScreenStyles.content]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      >
        <View style={[paymentsScreenStyles.header, { paddingTop: insets.top + 14 }]}>
          <View pointerEvents="none" style={paymentsScreenStyles.headerWaves}>
            <View style={paymentsScreenStyles.headerWaveBack} />
            <View style={paymentsScreenStyles.headerWaveFront} />
          </View>
          <View style={paymentsScreenStyles.headerCopy}>
            <Text accessibilityRole="header" style={paymentsScreenStyles.headerTitle}>{t('bills')}</Text>
            <Text style={paymentsScreenStyles.headerSubtitle}>{t('billsSubtitle')}</Text>
          </View>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Card>
          <SectionTitle>{t('currentMonthProgress', { month: displayMonth(month) })}</SectionTitle>
          {progress.total === 0
            ? <Text style={styles.muted}>{t('noActivePlan')}</Text>
            : <>
              <View style={paymentsScreenStyles.progressSummary}>
                <Text style={paymentsScreenStyles.progressCount}>{t('paidProgress', { paid: progress.completed, total: progress.total })}</Text>
                <Text style={paymentsScreenStyles.progressPercent}>{Math.round((progress.completed / progress.total) * 100)}%</Text>
              </View>
          <View accessibilityRole="progressbar" accessibilityLabel={t('paymentProgressA11y', { month: displayMonth(month) })} accessibilityValue={{ min: 0, max: progress.total, now: progress.completed }} style={paymentsScreenStyles.progressTrack}>
                <View style={[paymentsScreenStyles.progressFill, { width: `${Math.round((progress.completed / progress.total) * 100)}%` }]} />
              </View>
              <Text style={styles.muted}>{t('markedByYouDisclaimer')}</Text>
            </>}
        </Card>

        <Card>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, gap: 3 }}>
              <SectionTitle>{t('monthlyBoard')}</SectionTitle>
              <Text style={styles.muted}>{t('tapMonth')}</Text>
            </View>
            <PaymentActionButton icon="add" label={t('add')} accessibilityLabel={t('addPaymentPlan')} onPress={openNewPlan} disabled={Boolean(busyKey)} primary />
          </View>
          {schedules.length === 0
            ? <Text style={styles.muted}>{t('noPlanYet')}</Text>
            : useCompactBoard
              ? <View style={{ gap: 12 }}>
                {schedules.map((schedule) => (
                  <View key={schedule.payment_schedule_id} style={paymentsScreenStyles.planCard}>
                    <View style={{ gap: 5 }}>
                      <Text style={paymentsScreenStyles.planTitle}>{schedule.schedule_title}</Text>
                      <Text style={styles.muted}>{categoryLabel(schedule.category_code, t)} · {methodLabel(schedule.payment_method, t)}</Text>
                      <View style={paymentsScreenStyles.dateRangeChip}>
                      <Text style={paymentsScreenStyles.dateRangeText}>{displayMonth(schedule.start_month)} – {displayMonth(schedule.end_month)}</Text>
                      </View>
                    </View>
                    <View style={paymentsScreenStyles.monthGrid}>
                      {months.map((item) => {
                        const active = item >= schedule.start_month && item <= schedule.end_month;
                        const record = schedule.payment_records.find((payment) => payment.billing_month === item);
                        const checked = record?.payment_state === 'paid_by_user';
                        const busy = busyKey === `${schedule.payment_schedule_id}:${item}`;
                        return (
                          <Pressable
                            key={item}
                            accessibilityRole="checkbox"
                            accessibilityLabel={t('monthCellA11y', { title: schedule.schedule_title, month: displayMonth(item) })}
                            accessibilityHint={t('monthCellHint')}
                            accessibilityState={{ checked, disabled: !active || busy }}
                            disabled={!active || busy}
                            onPress={() => void toggleMonth(schedule, item)}
                            style={({ pressed }) => [
                              paymentsScreenStyles.monthCell,
                              !active && paymentsScreenStyles.monthCellInactive,
                              checked && paymentsScreenStyles.monthCellPaid,
                              active && !checked && item === month && paymentsScreenStyles.monthCellCurrent,
                              pressed && active && !busy && paymentsScreenStyles.monthCellPressed,
                            ]}
                          >
                            <Text style={[paymentsScreenStyles.monthLabel, !active && paymentsScreenStyles.monthLabelInactive, active && !checked && item === month && paymentsScreenStyles.monthLabelCurrent]}>{displayMonth(item)}</Text>
                            <Text style={[paymentsScreenStyles.monthMark, checked && paymentsScreenStyles.monthMarkPaid, active && !checked && item === month && paymentsScreenStyles.monthMarkCurrent, !active && paymentsScreenStyles.monthLabelInactive]}>{active ? (checked ? '✓' : '○') : '—'}</Text>
                            <Text style={[paymentsScreenStyles.monthState, checked && paymentsScreenStyles.monthStatePaid, !active && paymentsScreenStyles.monthLabelInactive]} numberOfLines={1}>
                              {checked ? record?.paid_at?.slice(0, 10) || t('markedPaid') : active ? item === month ? t('thisMonth') : t('markPaid') : t('notActive')}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    <View style={paymentsScreenStyles.planActions}>
                      <PaymentActionButton icon="edit" label={t('editPlan')} accessibilityLabel={t('editPlanA11y', { title: schedule.schedule_title })} onPress={() => editPlan(schedule)} disabled={Boolean(busyKey)} />
                      <PaymentActionButton icon="delete" label={t('deletePlan')} accessibilityLabel={t('deletePlanA11y', { title: schedule.schedule_title })} onPress={() => confirmDeletePlan(schedule)} disabled={Boolean(busyKey)} danger />
                    </View>
                  </View>
                ))}
              </View>
              : <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ gap: 8, minWidth: 790 }}>
                  <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
                    <Text style={{ color: colors.muted, fontSize: 12, width: 220 }}>{t('paymentPlan')}</Text>
                    {months.map((item) => <Text key={item} style={{ color: colors.muted, fontSize: 12, textAlign: 'center', width: 82 }}>{displayMonth(item)}</Text>)}
                  </View>
                  {schedules.map((schedule) => (
                    <View key={schedule.payment_schedule_id} style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
                      <View style={{ gap: 5, width: 220 }}>
                        <Text style={{ color: colors.ink, fontWeight: '700' }}>{schedule.schedule_title}</Text>
                        <Text style={styles.muted}>{categoryLabel(schedule.category_code, t)} · {methodLabel(schedule.payment_method, t)}</Text>
                        <View style={paymentsScreenStyles.dateRangeChip}>
                          <Text style={paymentsScreenStyles.dateRangeText}>{displayMonth(schedule.start_month)} – {displayMonth(schedule.end_month)}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                          <PaymentActionButton icon="edit" label={t('editPlan')} accessibilityLabel={t('editPlanA11y', { title: schedule.schedule_title })} onPress={() => editPlan(schedule)} disabled={Boolean(busyKey)} />
                          <PaymentActionButton icon="delete" label={t('deletePlan')} accessibilityLabel={t('deletePlanA11y', { title: schedule.schedule_title })} onPress={() => confirmDeletePlan(schedule)} disabled={Boolean(busyKey)} danger />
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
                            accessibilityLabel={t('monthCellA11y', { title: schedule.schedule_title, month: displayMonth(item) })}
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
              </ScrollView>}
        </Card>

        <Card>
          <View style={paymentsScreenStyles.suggestionHeader}>
            <SectionTitle>{t('suggestionsTitle')}</SectionTitle>
            {dismissedSuggestionIds.size > 0 ? <PaymentActionButton icon="add" label={t('undo')} accessibilityLabel={t('showDismissedSuggestions')} onPress={() => setDismissedSuggestionIds(new Set())} /> : null}
          </View>
          <Text style={styles.muted}>{t('suggestionsDescription')}</Text>
          {suggestions.length === 0
            ? <Text style={styles.muted}>{t('noUnlinkedPayments')}</Text>
            : visibleSuggestions.length === 0
              ? <Text style={styles.muted}>{t('suggestionsHidden')}</Text>
              : visibleSuggestions.slice(0, 8).map((record) => (
                <View key={record.payment_record_id} style={paymentsScreenStyles.suggestionRow}>
                  <View style={paymentsScreenStyles.suggestionTitleRow}>
                    <Text style={[paymentsScreenStyles.planTitle, paymentsScreenStyles.suggestionTitle]}>{record.record_title}</Text>
                    <View style={paymentsScreenStyles.suggestionActions}>
                      <PaymentActionButton icon="add" label={t('usePlan')} accessibilityLabel={t('useRecordAsPlan', { title: record.record_title })} onPress={() => selectSuggestion(record)} disabled={Boolean(busyKey)} primary />
                      <PaymentActionButton
                        icon="delete"
                        label={t('dismissSuggestion')}
                        accessibilityLabel={t('dismissRecordSuggestion', { title: record.record_title })}
                        onPress={() => setDismissedSuggestionIds((current) => new Set(current).add(record.payment_record_id))}
                        disabled={Boolean(busyKey)}
                        danger
                        iconOnly
                      />
                    </View>
                  </View>
                  <View style={paymentsScreenStyles.suggestionMeta}>
                    <View style={paymentsScreenStyles.dateRangeChip}>
                      <Text style={paymentsScreenStyles.dateRangeText}>{record.billing_month ? displayMonth(record.billing_month) : t('monthUnknown')}</Text>
                    </View>
                    <Text style={paymentsScreenStyles.categoryChip}>{categoryLabel(record.category_code, t)}</Text>
                  </View>
                </View>
              ))}
        </Card>

        <Card>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, gap: 3 }}>
              <SectionTitle>{t('paymentHistory')}</SectionTitle>
              <Text style={styles.muted}>{t('paymentsMarkedByYou')}</Text>
            </View>
            {history.length > 0 ? (
              <PaymentActionButton
                icon="delete"
                label={bulkDeleteProgress ? `${bulkDeleteProgress.current}/${bulkDeleteProgress.total}` : t('deleteAllHistory')}
                accessibilityLabel={t('deleteAllHistoryTitle')}
                onPress={confirmDeleteAllHistory}
                disabled={Boolean(busyKey)}
                danger
              />
            ) : null}
          </View>
          {history.length === 0
            ? <Text style={styles.muted}>{t('noPaidHistory')}</Text>
            : history.map((record) => (
              <View key={record.payment_record_id} style={paymentsScreenStyles.historyRow}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ color: colors.ink, fontWeight: '700' }}>{record.record_title}</Text>
                  <View style={paymentsScreenStyles.suggestionMeta}>
                    <View style={paymentsScreenStyles.dateRangeChip}><Text style={paymentsScreenStyles.dateRangeText}>{record.billing_month ? displayMonth(record.billing_month) : t('monthUnknown')}</Text></View>
                    <Text style={paymentsScreenStyles.paidAtText}>{recordedLabel(record, t)}</Text>
                  </View>
                </View>
                <PaymentActionButton
                  icon="delete"
                  label={busyKey === `delete-record:${record.payment_record_id}` ? t('deleting') : t('delete')}
                  accessibilityLabel={t('deleteHistoryBody', { title: record.record_title })}
                  onPress={() => confirmDeleteHistoryRecord(record)}
                  disabled={Boolean(busyKey)}
                  danger
                />
              </View>
            ))}
        </Card>
      </ScrollView>

      <Modal visible={editorOpen} transparent animationType="slide" onRequestClose={closeEditor}>
        <View style={paymentsScreenStyles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={paymentsScreenStyles.modalKeyboardArea}>
            <View style={paymentsScreenStyles.modalSheet}>
              <View style={paymentsScreenStyles.modalHeader}>
                <View style={paymentsScreenStyles.modalHandle} />
                <View style={paymentsScreenStyles.modalHeadingRow}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={paymentsScreenStyles.modalTitle}>{editingScheduleId === undefined ? t('addPaymentPlan') : t('editPaymentPlan')}</Text>
                    <Text style={paymentsScreenStyles.modalSubtitle}>{editingScheduleId === undefined ? t('newPlanSubtitle') : t('editPlanSubtitle')}</Text>
                  </View>
                  <PaymentActionButton icon="close" label={t('close')} accessibilityLabel={t('closePlanForm')} onPress={closeEditor} disabled={busyKey === 'save-plan'} iconOnly />
                </View>
              </View>
              <ScrollView keyboardShouldPersistTaps="handled" style={paymentsScreenStyles.modalScroll} contentContainerStyle={[paymentsScreenStyles.modalContent, { paddingBottom: Math.max(24, insets.bottom + 16) }]}>
              <Field label={t('planName')} value={title} onChangeText={setTitle} placeholder={t('planNamePlaceholder')} autoCapitalize="sentences" error={formError} />
              <ChoiceGroup label={t('type')} value={category.code} options={CATEGORIES.map((item) => ({ ...item, label: categoryLabel(item.code, t) }))} onChange={(code) => setCategory(CATEGORIES.find((item) => item.code === code) || CATEGORIES[0]!)} />
              <ChoiceGroup label={t('paymentMethod')} value={method.code} options={METHODS.map((item) => ({ ...item, label: methodLabel(item.code, t) }))} onChange={(code) => setMethod(METHODS.find((item) => item.code === code) || METHODS[0]!)} />
              <Field label={t('startMonth')} value={startMonth} onChangeText={setStartMonth} placeholder="YYYY-MM" keyboardType="numbers-and-punctuation" />
              <Field label={t('expectedEndMonth')} value={endMonth} onChangeText={setEndMonth} placeholder="YYYY-MM" keyboardType="numbers-and-punctuation" />
                <Pressable accessibilityRole="button" accessibilityState={{ disabled: busyKey === 'save-plan' }} onPress={() => void savePlan()} disabled={busyKey === 'save-plan'} style={({ pressed }) => [paymentsScreenStyles.modalSaveButton, busyKey === 'save-plan' && paymentsScreenStyles.actionButtonDisabled, pressed && busyKey !== 'save-plan' && paymentsScreenStyles.actionButtonPressed]}>
                  <Text style={paymentsScreenStyles.modalSaveText}>{busyKey === 'save-plan' ? t('saving') : editingScheduleId === undefined ? t('savePaymentPlan') : t('saveChanges')}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ disabled: busyKey === 'save-plan' }} onPress={closeEditor} disabled={busyKey === 'save-plan'} style={({ pressed }) => [paymentsScreenStyles.modalCancelButton, busyKey === 'save-plan' && paymentsScreenStyles.actionButtonDisabled, pressed && busyKey !== 'save-plan' && paymentsScreenStyles.actionButtonPressed]}>
                  <Text style={paymentsScreenStyles.modalCancelText}>{t('cancel')}</Text>
                </Pressable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

const paymentsScreenStyles = StyleSheet.create({
  content: { paddingTop: 20 },
  header: { backgroundColor: billUiColors.blue, backgroundImage: 'linear-gradient(120deg, #0862D8 0%, #1A73E8 58%, #43A5F7 100%)', boxShadow: '0 3px 7px rgba(25, 59, 115, 0.14)', marginHorizontal: -20, marginTop: -20, minHeight: 210, overflow: 'hidden', paddingBottom: 45, paddingHorizontal: 20, position: 'relative' },
  headerWaves: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  headerWaveBack: { backgroundColor: '#B8DDFF', borderRadius: 999, bottom: -48, height: 104, position: 'absolute', right: '-22%', transform: [{ rotate: '7deg' }], width: '142%' },
  headerWaveFront: { backgroundColor: billUiColors.canvas, borderRadius: 999, bottom: -89, height: 114, left: '-22%', position: 'absolute', transform: [{ rotate: '-6deg' }], width: '126%' },
  headerCopy: { gap: 4, position: 'relative' },
  headerTitle: { color: colors.white, fontSize: 32, fontWeight: '700' },
  headerSubtitle: { color: colors.white, fontSize: 14, lineHeight: 20, maxWidth: 300 },
  modalOverlay: { backgroundColor: 'rgba(18,33,63,0.46)', flex: 1, justifyContent: 'flex-end' },
  modalKeyboardArea: { justifyContent: 'flex-end', width: '100%' },
  modalSheet: { backgroundColor: billUiColors.white, borderColor: billUiColors.blueLine, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, maxHeight: '92%', overflow: 'hidden', width: '100%' },
  modalHeader: { borderBottomColor: billUiColors.blueLine, borderBottomWidth: 1, gap: 10, paddingBottom: 14, paddingHorizontal: 20, paddingTop: 10 },
  modalHandle: { alignSelf: 'center', backgroundColor: '#C7D7E8', borderRadius: 99, height: 4, width: 38 },
  modalHeadingRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  modalTitle: { color: billUiColors.ink, fontSize: 20, fontWeight: '700' },
  modalSubtitle: { color: billUiColors.muted, fontSize: 13, lineHeight: 18 },
  modalScroll: { flexShrink: 1 },
  modalContent: { gap: 14, paddingHorizontal: 20, paddingTop: 16 },
  modalSaveButton: { alignItems: 'center', backgroundColor: billUiColors.blue, borderRadius: 12, justifyContent: 'center', minHeight: 48, paddingHorizontal: 16 },
  modalSaveText: { color: billUiColors.white, fontSize: 15, fontWeight: '700' },
  modalCancelButton: { alignItems: 'center', borderRadius: 10, justifyContent: 'center', minHeight: 44 },
  modalCancelText: { color: billUiColors.blueDeep, fontSize: 14, fontWeight: '700' },
  choiceOption: { backgroundColor: billUiColors.white, borderColor: billUiColors.blueLine, borderRadius: 10, borderWidth: 1, flexBasis: '46%', flexGrow: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 10, paddingVertical: 8 },
  choiceOptionSelected: { backgroundColor: billUiColors.blueLight, borderColor: billUiColors.blue, borderWidth: 1.5 },
  choiceOptionText: { color: billUiColors.muted, fontSize: 12, fontWeight: '600' },
  choiceOptionTextSelected: { color: billUiColors.blueDeep, fontWeight: '700' },
  progressSummary: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  progressCount: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  progressPercent: { color: billUiColors.blueDeep, fontSize: 16, fontWeight: '700' },
  progressTrack: { backgroundColor: colors.line, borderRadius: 99, height: 8, overflow: 'hidden' },
  progressFill: { backgroundColor: billUiColors.blue, borderRadius: 99, height: '100%' },
  planCard: { backgroundColor: '#FAFCFE', borderColor: colors.line, borderRadius: 12, borderWidth: 1, gap: 10, padding: 12 },
  planTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  monthCell: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 10, borderWidth: 1, flexBasis: '30%', flexGrow: 1, gap: 1, height: 76, justifyContent: 'center', minWidth: 76, paddingHorizontal: 4 },
  monthCellInactive: { backgroundColor: colors.canvas },
  monthCellPaid: { backgroundColor: '#E9F6F1', borderColor: colors.success },
  monthCellCurrent: { backgroundColor: billUiColors.blueLight, borderColor: '#8AB9EA' },
  monthCellPressed: { opacity: 0.72 },
  monthLabel: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  monthLabelInactive: { color: colors.muted },
  monthLabelCurrent: { color: billUiColors.blueDeep },
  monthMark: { color: billUiColors.blue, fontSize: 18, fontWeight: '800', lineHeight: 21 },
  monthMarkPaid: { color: colors.success },
  monthMarkCurrent: { color: billUiColors.blueDeep },
  monthState: { color: colors.muted, fontSize: 10, lineHeight: 13, textAlign: 'center' },
  monthStatePaid: { color: colors.success, fontWeight: '600' },
  planActions: { flexDirection: 'row', gap: 8 },
  actionButton: { alignItems: 'center', backgroundColor: billUiColors.blueLight, borderColor: billUiColors.blueLine, borderRadius: 10, borderWidth: 1, flexDirection: 'row', gap: 6, justifyContent: 'center', minHeight: 44, paddingHorizontal: 10 },
  actionButtonPrimary: { backgroundColor: billUiColors.blue, borderColor: billUiColors.blue },
  actionButtonDanger: { backgroundColor: billUiColors.dangerLight, borderColor: '#F6C9CE' },
  actionButtonIconOnly: { height: 44, paddingHorizontal: 0, width: 44 },
  actionButtonDisabled: { opacity: 0.5 },
  actionButtonPressed: { opacity: 0.72 },
  actionCaption: { color: billUiColors.ink, fontSize: 12, fontWeight: '700' },
  actionCaptionPrimary: { color: billUiColors.white },
  actionCaptionDanger: { color: billUiColors.danger },
  glyphCanvas: { alignItems: 'center', height: 20, justifyContent: 'center', position: 'relative', width: 20 },
  pencilBody: { borderRadius: 2, height: 15, position: 'absolute', transform: [{ rotate: '42deg' }], width: 4 },
  pencilTip: { borderLeftColor: 'transparent', borderLeftWidth: 3, borderRightColor: 'transparent', borderRightWidth: 3, borderTopWidth: 5, bottom: 1, position: 'absolute', transform: [{ rotate: '42deg' }] },
  binHandle: { borderRadius: 1, height: 2, position: 'absolute', top: 1, width: 7 },
  binLid: { borderRadius: 1, height: 2, position: 'absolute', top: 4, width: 16 },
  binBody: { alignItems: 'center', borderBottomLeftRadius: 3, borderBottomRightRadius: 3, borderBottomWidth: 1.7, borderLeftWidth: 1.7, borderRightWidth: 1.7, flexDirection: 'row', gap: 3, height: 11, justifyContent: 'center', position: 'absolute', top: 7, width: 12 },
  binLine: { borderRadius: 1, height: 6, width: 1.5 },
  dateRangeChip: { alignSelf: 'flex-start', backgroundColor: billUiColors.blueLight, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 },
  dateRangeText: { color: billUiColors.blueDeep, fontSize: 11, fontWeight: '700' },
  categoryChip: { alignSelf: 'flex-start', backgroundColor: '#F1F4F8', borderRadius: 8, color: colors.muted, fontSize: 11, fontWeight: '600', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5 },
  suggestionRow: { borderTopColor: colors.line, borderTopWidth: 1, gap: 9, paddingTop: 12 },
  suggestionTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  suggestionTitle: { flex: 1, minWidth: 0 },
  suggestionActions: { alignItems: 'center', flexDirection: 'row', flexShrink: 0, gap: 6 },
  suggestionHeader: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  suggestionMeta: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  historyRow: { alignItems: 'center', borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', gap: 12, justifyContent: 'space-between', paddingTop: 10 },
  paidAtText: { color: colors.success, fontSize: 11, fontWeight: '600' },
});
