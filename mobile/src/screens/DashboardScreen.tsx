import { useCallback, useState } from 'react';
import { ImageBackground, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { api, userFacingError } from '../api/client';
import type { Dashboard, Todo } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import { LoadingState, StateMessage } from '../components/Ui';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import type { RootStackParamList } from '../navigation/types';
import { getMonthlyPaymentStatus } from '../dashboard/monthlyPaymentStatus';
import { selectDashboardTodoPreview } from '../dashboard/todoPreview';
import { getImportancePresentation, loadHomeDashboard, openHomeTab, startHomeDocumentFlow } from '../dashboard/homeBehavior';
import { formatDate } from '../utils/format';
import { styles } from '../theme';
import { useUiLanguage } from '../localization/UiLanguageContext';

const homeColors = {
  blue: '#1A73E8', blueDark: '#0862D8', blueLight: '#EFF6FF', blueLine: '#E1EAF5',
  canvas: '#F3F8FE', muted: '#526483', ink: '#12213F', white: '#FFFFFF',
  high: '#CF2734', highBg: '#FDE8EB', medium: '#C67600', mediumBg: '#FFF0D9',
  low: '#145FCC', lowBg: '#E3EEFF', success: '#177F4A', successBg: '#E1F7E9',
  warning: '#A96200', warningBg: '#FFF1DB', neutralBg: '#EDF2F8',
};

function ImportanceChip({ importance }: { importance: string }) {
  const { t } = useUiLanguage();
  const { color, backgroundColor } = getImportancePresentation(importance);
  const label = importance === 'high' ? t('priorityHigh') : importance === 'medium' ? t('priorityMedium') : importance === 'low' ? t('priorityLow') : t('priorityUnknown');
  return <View style={{ alignSelf: 'flex-start', alignItems: 'center', backgroundColor, borderRadius: 999, flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingVertical: 6 }}>
    <View style={{ backgroundColor: color, borderRadius: 4, height: 8, width: 8 }} />
    <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{label}</Text>
  </View>;
}

function DueIcon() {
  return <View accessible={false} style={{ borderColor: homeColors.muted, borderRadius: 3, borderWidth: 1.5, height: 13, marginRight: 5, width: 14 }}>
    <View style={{ backgroundColor: homeColors.muted, height: 2, left: 0, position: 'absolute', right: 0, top: 3 }} />
    <View style={{ backgroundColor: homeColors.muted, borderRadius: 1, height: 3, left: 3, position: 'absolute', top: -3, width: 1.5 }} />
    <View style={{ backgroundColor: homeColors.muted, borderRadius: 1, height: 3, position: 'absolute', right: 3, top: -3, width: 1.5 }} />
  </View>;
}

function TodoPreviewRow({ todo, last }: { todo: Todo; last: boolean }) {
  const { t } = useUiLanguage();
  return <View style={{ alignItems: 'center', borderBottomColor: last ? 'transparent' : homeColors.blueLine, borderBottomWidth: 1, flexDirection: 'row', gap: 10, minHeight: 70, paddingVertical: 10 }}>
    <View style={{ backgroundColor: getImportancePresentation(todo.importance_code).color, borderRadius: 2, height: 44, width: 3 }} />
    <View style={{ flex: 1, gap: 5, minWidth: 0 }}>
      <Text numberOfLines={2} style={{ color: homeColors.ink, fontSize: 15, fontWeight: '700' }}>{todo.title}</Text>
      <View style={{ alignItems: 'center', flexDirection: 'row' }}><DueIcon /><Text style={{ color: homeColors.muted, flexShrink: 1, fontSize: 12 }}>{todo.due_at ? t('duePrefix', { date: formatDate(todo.due_at) }) : t('dueUnconfirmed')}</Text></View>
    </View>
    <ImportanceChip importance={todo.importance_code} />
  </View>;
}

function DocumentIllustration() {
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ alignItems: 'center', height: 118, justifyContent: 'center', transform: [{ rotate: '8deg' }], width: 108 }}>
    <View style={{ alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 7, elevation: 5, height: 88, justifyContent: 'center', paddingTop: 4, shadowColor: '#0756B7', shadowOpacity: 0.18, shadowRadius: 5, width: 63 }}>
      <View style={{ backgroundColor: '#8FCCFF', borderRadius: 3, height: 5, marginBottom: 8, width: 35 }} />
      {[34, 29, 25].map((width, index) => <View key={index} style={{ backgroundColor: '#69A9F5', borderRadius: 3, height: 4, marginBottom: 6, width }} />)}
      <View style={{ alignItems: 'center', backgroundColor: homeColors.blue, borderColor: '#FFFFFF', borderRadius: 12, borderWidth: 2, bottom: -8, height: 26, justifyContent: 'center', position: 'absolute', right: -11, width: 26 }}>
        <View style={{ borderBottomColor: '#FFFFFF', borderBottomWidth: 2, borderLeftColor: '#FFFFFF', borderLeftWidth: 2, height: 8, marginTop: -3, transform: [{ rotate: '-45deg' }], width: 5 }} />
      </View>
    </View>
  </View>;
}

function ScannerIllustration() {
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ alignItems: 'center', backgroundColor: '#D9EAFF', borderRadius: 14, height: 126, justifyContent: 'center', width: 118 }}>
    <View style={{ alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 8, elevation: 2, height: 78, justifyContent: 'center', paddingTop: 7, shadowColor: '#2C69B1', shadowOpacity: 0.12, shadowRadius: 4, width: 57 }}>
      <View style={{ backgroundColor: '#8FCCFF', borderRadius: 3, height: 5, marginBottom: 8, width: 31 }} />
      {[32, 27, 22].map((width, index) => <View key={index} style={{ backgroundColor: '#69A9F5', borderRadius: 2, height: 4, marginBottom: 5, width }} />)}
      <View style={{ backgroundColor: '#16C8E8', height: 3, left: -15, position: 'absolute', right: -15, top: 42 }} />
    </View>
    {([['top', 'left'], ['top', 'right'], ['bottom', 'left'], ['bottom', 'right']] as const).map(([vertical, horizontal]) => <View key={`${vertical}-${horizontal}`} style={{ borderColor: homeColors.blue, borderTopLeftRadius: vertical === 'top' && horizontal === 'left' ? 8 : 0, borderTopRightRadius: vertical === 'top' && horizontal === 'right' ? 8 : 0, borderBottomLeftRadius: vertical === 'bottom' && horizontal === 'left' ? 8 : 0, borderBottomRightRadius: vertical === 'bottom' && horizontal === 'right' ? 8 : 0, borderLeftWidth: horizontal === 'left' ? 3 : 0, borderRightWidth: horizontal === 'right' ? 3 : 0, borderTopWidth: vertical === 'top' ? 3 : 0, borderBottomWidth: vertical === 'bottom' ? 3 : 0, height: 22, position: 'absolute', [vertical]: 9, [horizontal]: 9, width: 22 }} />)}
  </View>;
}

function CardShell({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[{ backgroundColor: homeColors.white, borderColor: homeColors.blueLine, borderRadius: 14, borderWidth: 1, elevation: 3, gap: 12, padding: 16, shadowColor: '#193B73', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.09, shadowRadius: 12 }, style]}>{children}</View>;
}

function SectionLink({ label, detail, hint, onPress }: { label: string; detail: string; hint: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityHint={hint} onPress={onPress} style={({ pressed }) => ({ alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: 58, opacity: pressed ? 0.72 : 1 })}>
    <View accessible={false} style={{ alignItems: 'center', backgroundColor: homeColors.blueLight, borderRadius: 13, height: 54, justifyContent: 'center', width: 54 }}>
      <View style={{ borderColor: homeColors.blue, borderRadius: 5, borderWidth: 2, height: 31, justifyContent: 'center', paddingHorizontal: 5, paddingTop: 6, width: 24 }}>
        <View style={{ backgroundColor: homeColors.blue, borderRadius: 2, height: 2, marginBottom: 3, width: 10 }} /><View style={{ backgroundColor: homeColors.blue, borderRadius: 2, height: 2, marginBottom: 3, width: 10 }} /><View style={{ backgroundColor: homeColors.blue, borderRadius: 2, height: 2, width: 10 }} />
        <View style={{ alignSelf: 'center', backgroundColor: '#FFFFFF', borderColor: homeColors.blue, borderRadius: 4, borderWidth: 2, height: 8, position: 'absolute', top: -7, width: 8 }} />
      </View>
    </View>
    <View style={{ flex: 1, gap: 3 }}><Text style={{ color: homeColors.ink, fontSize: 18, fontWeight: '700' }}>{label}</Text><Text style={{ color: homeColors.muted, fontSize: 13 }}>{detail}</Text></View>
    <Text accessible={false} style={{ color: homeColors.muted, fontSize: 29, lineHeight: 32 }}>›</Text>
  </Pressable>;
}

function CameraIcon() {
  return <View accessible={false} style={{ alignItems: 'center', borderColor: '#FFFFFF', borderRadius: 6, borderWidth: 2.5, height: 23, justifyContent: 'center', marginRight: 10, width: 30 }}>
    <View style={{ backgroundColor: '#FFFFFF', borderRadius: 2, height: 4, position: 'absolute', top: -5, width: 11 }} />
    <View style={{ borderColor: '#FFFFFF', borderRadius: 8, borderWidth: 2, height: 12, width: 12 }} />
  </View>;
}

export function DashboardScreen() {
  const { t } = useUiLanguage();
  const { token, user, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { reset: resetDocumentFlow } = useDocumentFlow();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(async (isRefresh = false) => {
    await loadHomeDashboard({ token, isRefresh, getDashboard: api.dashboard.get, signOut, setDashboard, setLoading, setRefreshing, setError, toUserMessage: userFacingError });
  }, [signOut, token]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const startDocumentFlow = () => startHomeDocumentFlow(resetDocumentFlow, () => navigation.navigate('DocumentPreparation'));
  const openTab = (screen: 'ToDo' | 'Payments') => openHomeTab(screen, (tab) => navigation.navigate('MainTabs', { screen: tab }));

  if (loading && !dashboard) return <><StatusBar style={focused ? 'light' : 'dark'} /><LoadingState label={t('loadingHome')} /></>;
  if (error && !dashboard) return <><StatusBar style="dark" /><ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}><StateMessage message={error} actionLabel={t('retry')} onAction={() => void load()} /></ScrollView></>;
  if (!dashboard) return <><StatusBar style="dark" /><ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}><StateMessage message={t('noHomeDataYet')} actionLabel={t('retry')} onAction={() => void load()} /></ScrollView></>;

  const previewTodos = selectDashboardTodoPreview(dashboard.todo_preview.overdue, dashboard.todo_preview.upcoming);
  const paymentStatus = getMonthlyPaymentStatus(dashboard.payment_summary.record_count, dashboard.payment_summary.state_counts.paid_by_user);
  const paymentTone = paymentStatus.status === 'paid'
    ? { color: homeColors.success, backgroundColor: homeColors.successBg, icon: '✓' }
    : paymentStatus.status === 'attention'
      ? { color: homeColors.warning, backgroundColor: homeColors.warningBg, icon: '!' }
      : { color: homeColors.muted, backgroundColor: homeColors.neutralBg, icon: 'i' };

  return <>
    <StatusBar style={focused ? 'light' : 'dark'} />
    <ScrollView
      style={{ flex: 1, backgroundColor: homeColors.canvas }}
      contentContainerStyle={{ gap: 16, paddingBottom: 20 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={homeColors.blue} colors={[homeColors.blue]} />}
    >
      <ImageBackground source={require('../../assets/home/home-header.png')} resizeMode="stretch" style={{ boxShadow: '0 3px 7px rgba(25, 59, 115, 0.14)', minHeight: 210, paddingBottom: 45, overflow: 'hidden', paddingHorizontal: 20, paddingTop: insets.top + 14 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, gap: 4, paddingRight: 8 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 15 }}>{user?.display_name ? t('welcomeUser', { name: user.display_name }) : t('welcome')}</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 32, fontWeight: '700' }}>{t('home')}</Text>
          </View>
          <DocumentIllustration />
        </View>
      </ImageBackground>

      {error ? <Text style={[styles.error, { marginHorizontal: 20 }]}>{error}</Text> : null}

      <CardShell style={{ marginHorizontal: 16, marginTop: -24 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 16 }}>
          <ScannerIllustration />
          <View style={{ flex: 1, gap: 9, justifyContent: 'center', minWidth: 0 }}>
            <Text style={{ color: homeColors.ink, fontSize: 18, fontWeight: '700' }}>{t('readDocument')}</Text>
            <Text style={{ color: homeColors.muted, fontSize: 13, lineHeight: 19 }}>{t('documentHint')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={startDocumentFlow}
              style={({ pressed }) => ({
                alignItems: 'center', justifyContent: 'center', flexDirection: 'row',
                backgroundColor: homeColors.blue,
                backgroundImage: 'linear-gradient(100deg, #258AF6 0%, #1A73E8 65%, #0862D8 100%)',
                borderRadius: 12, minHeight: 50, paddingHorizontal: 8, paddingVertical: 8,
                opacity: pressed ? 0.86 : 1,
              })}
            >
              <CameraIcon />
              <Text style={{ color: homeColors.white, flexShrink: 1, fontSize: 15, fontWeight: '700' }}>{t('openCamera')}</Text>
            </Pressable>
          </View>
        </View>
      </CardShell>

      <CardShell style={{ marginHorizontal: 16 }}>
        <SectionLink label={t('todoPreview')} detail={t('taskCount', { count: previewTodos.length })} hint={t('openTasks')} onPress={() => openTab('ToDo')} />
        {previewTodos.length === 0
          ? <View style={{ gap: 3, paddingLeft: 66, paddingVertical: 3 }}><Text style={{ color: homeColors.ink, fontSize: 14, fontWeight: '600' }}>{t('allCaughtUp')}</Text><Text style={{ color: homeColors.muted, fontSize: 13 }}>{t('noOpenTodos')}</Text></View>
          : previewTodos.map((todo, index) => <TodoPreviewRow key={todo.todo_id} todo={todo} last={index === previewTodos.length - 1} />)}
      </CardShell>

      <Pressable accessibilityRole="button" accessibilityHint={t('openBills')} onPress={() => openTab('Payments')} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
        <CardShell style={{ flexDirection: 'row', marginHorizontal: 16, minHeight: 100 }}>
          <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ alignItems: 'center', backgroundColor: homeColors.blueLight, borderRadius: 28, height: 56, justifyContent: 'center', width: 56 }}>
            <View style={{ borderColor: homeColors.blue, borderRadius: 7, borderWidth: 2, height: 27, justifyContent: 'center', paddingLeft: 13, width: 36 }}><View style={{ backgroundColor: homeColors.blue, borderRadius: 2, height: 4, width: 4 }} /><View style={{ backgroundColor: homeColors.blue, height: 2, left: 0, position: 'absolute', right: 0, top: 7 }} /></View>
          </View>
          <View style={{ flex: 1, gap: 5, justifyContent: 'center', minWidth: 0 }}>
            <Text style={{ color: homeColors.ink, fontSize: 17, fontWeight: '700' }}>{t('thisMonthPayments')}</Text>
            <Text style={{ color: paymentTone.color, fontSize: 14, fontWeight: '700' }}>{paymentStatus.status === 'unavailable' ? t('paymentStatusUnavailable') : paymentStatus.status === 'none' ? t('noPaymentRecords') : paymentStatus.status === 'paid' ? t('allPaymentsMarkedPaid') : t('paymentsNeedAttention')}</Text>
            <Text style={{ color: homeColors.muted, fontSize: 12, lineHeight: 17 }}>{paymentStatus.status === 'unavailable' ? t('refreshHomeForPayment') : paymentStatus.status === 'none' ? t('addPaymentToTrack') : paymentStatus.status === 'paid' ? t('paidPaymentCount', { paid: dashboard.payment_summary.state_counts.paid_by_user, total: dashboard.payment_summary.record_count }) : t('unpaidPaymentCount', { unpaid: dashboard.payment_summary.record_count - dashboard.payment_summary.state_counts.paid_by_user, total: dashboard.payment_summary.record_count })}</Text>
          </View>
          <View accessible={false} style={{ alignItems: 'center', alignSelf: 'center', backgroundColor: paymentTone.backgroundColor, borderRadius: 11, height: 22, justifyContent: 'center', marginRight: 8, width: 22 }}><Text style={{ color: paymentTone.color, fontSize: 15, fontWeight: '800', lineHeight: 18 }}>{paymentTone.icon}</Text></View>
          <Text accessible={false} style={{ alignSelf: 'center', color: homeColors.muted, fontSize: 27 }}>›</Text>
        </CardShell>
      </Pressable>
    </ScrollView>
  </>;
}
