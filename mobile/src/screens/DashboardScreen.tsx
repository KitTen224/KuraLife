import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ApiError, api, userFacingError } from '../api/client';
import type { Dashboard, Todo } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import { Card, LoadingState, PrimaryButton, SectionTitle, StateMessage } from '../components/Ui';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import type { RootStackParamList } from '../navigation/types';
import { formatBillingMonth, getMonthlyPaymentStatus } from '../dashboard/monthlyPaymentStatus';
import { formatDate } from '../utils/format';
import { colors, styles } from '../theme';

const importanceLabels: Record<string, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  unknown: 'Unknown',
};

function ImportanceChip({ importance }: { importance: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 12, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 4 }}>
      <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '700' }}>{importanceLabels[importance] || 'Unknown'}</Text>
    </View>
  );
}

function TodoPreviewRow({ todo }: { todo: Todo }) {
  return (
    <View style={{ borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', gap: 12, justifyContent: 'space-between', paddingTop: 12 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: colors.ink, fontWeight: '700' }}>{todo.title}</Text>
        <Text style={styles.muted}>{todo.due_at ? `Due ${formatDate(todo.due_at)}` : 'Due date not confirmed'}</Text>
      </View>
      <ImportanceChip importance={todo.importance_code} />
    </View>
  );
}

export function DashboardScreen() {
  const { token, user, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { reset: resetDocumentFlow } = useDocumentFlow();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();

  const load = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(undefined);
    try {
      setDashboard(await api.dashboard.get(token));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [signOut, token]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const startDocumentFlow = () => { resetDocumentFlow(); navigation.navigate('DocumentPreparation'); };

  if (loading && !dashboard) return <LoadingState label="Loading Home…" />;
  if (error && !dashboard) return <ScrollView contentContainerStyle={styles.content}><StateMessage message={error} actionLabel="Retry" onAction={() => void load()} /></ScrollView>;
  if (!dashboard) return <ScrollView contentContainerStyle={styles.content}><StateMessage message="No Home data yet." actionLabel="Retry" onAction={() => void load()} /></ScrollView>;

  const previewTodos = [...dashboard.todo_preview.overdue, ...dashboard.todo_preview.upcoming].slice(0, 5);
  const paymentStatus = getMonthlyPaymentStatus(dashboard.payment_summary.record_count, dashboard.payment_summary.state_counts.paid_by_user);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
    >
      <View style={{ gap: 4 }}>
        <Text style={styles.title}>Home</Text>
        <Text style={styles.subtitle}>{user?.display_name ? `Welcome, ${user.display_name}.` : 'Your tasks and monthly payments at a glance.'}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Card>
        <SectionTitle>Read a document</SectionTitle>
        <Text style={styles.muted}>Capture up to 10 pages, review them and try the local Mock AI flow. Nothing is uploaded to an AI provider.</Text>
        <PrimaryButton label="Open camera" onPress={startDocumentFlow} />
      </Card>

      <Card>
        <SectionTitle>ToDo preview</SectionTitle>
        {previewTodos.length === 0
          ? <Text style={styles.muted}>No open ToDos.</Text>
          : previewTodos.map((todo) => <TodoPreviewRow key={todo.todo_id} todo={todo} />)}
      </Card>

      <Card>
        <SectionTitle>This month · {formatBillingMonth(dashboard.payment_summary.billing_month)}</SectionTitle>
        <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700' }}>{paymentStatus.title}</Text>
        <Text style={styles.muted}>{paymentStatus.detail}</Text>
      </Card>
    </ScrollView>
  );
}
