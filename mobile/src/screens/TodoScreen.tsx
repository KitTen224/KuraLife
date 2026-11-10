import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { ApiError, api, userFacingError } from '../api/client';
import type { Todo } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import { Card, Field, LoadingState, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
import { formatDate } from '../utils/format';
import { colors, styles } from '../theme';

type TodoView = 'all' | 'overdue' | 'due_soon' | 'completed';

export function TodoScreen() {
  const { token, signOut } = useAuth();
  const [view, setView] = useState<TodoView>('all');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<number>();
  const [error, setError] = useState<string>();

  const load = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(undefined);
    try {
      setTodos((await api.todos.list(token, view)).todos);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [signOut, token, view]);

  useEffect(() => { void load(); }, [load]);

  const createTodo = async () => {
    if (!token || !title.trim()) return;
    if (dueAt && !/^\d{4}-\d{2}-\d{2}$/.test(dueAt)) {
      setError('Due date must use YYYY-MM-DD.');
      return;
    }
    setError(undefined);
    try {
      await api.todos.create(token, { title: title.trim(), due_at: dueAt || null });
      setTitle('');
      setDueAt('');
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    }
  };

  const complete = async (todo: Todo) => {
    if (!token) return;
    setBusyId(todo.todo_id);
    try {
      await api.todos.complete(token, todo.todo_id);
      await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setBusyId(undefined);
    }
  };

  if (loading && todos.length === 0) return <LoadingState label="Loading ToDos…" />;

  return <FlatList style={styles.screen} contentContainerStyle={styles.content} data={todos} keyExtractor={(item) => String(item.todo_id)} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />} ListHeaderComponent={<View style={{ gap: 16 }}><Text style={styles.title}>ToDo</Text><Text style={styles.subtitle}>Saved manual ToDos from your account. AI candidates are not created in Stage 4.</Text>{error ? <Text style={styles.error}>{error}</Text> : null}<Card><Text style={{ color: colors.ink, fontWeight: '700' }}>Create a ToDo</Text><Field label="Title" value={title} onChangeText={setTitle} autoCapitalize="sentences" placeholder="e.g. Renew residence card" /><Field label="Due date (optional)" value={dueAt} onChangeText={setDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" /><PrimaryButton label="Save ToDo" onPress={() => void createTodo()} disabled={!title.trim()} /></Card><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{([['all', 'Open'], ['overdue', 'Overdue'], ['due_soon', 'Due soon'], ['completed', 'Completed']] as const).map(([key, label]) => <SecondaryButton key={key} label={label} onPress={() => setView(key)} />)}</View></View>} ListEmptyComponent={<StateMessage message={view === 'completed' ? 'No completed ToDos yet.' : 'No ToDos in this view.'} />} renderItem={({ item }) => <Card><Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700' }}>{item.title}</Text><Text style={styles.muted}>{item.due_at ? `Due ${formatDate(item.due_at)}` : 'Due date not confirmed'}</Text><Text style={{ color: item.status_code === 'completed' ? colors.success : colors.primary, fontWeight: '700' }}>{item.status_code}</Text>{item.status_code === 'open' ? <PrimaryButton label={busyId === item.todo_id ? 'Saving…' : 'Mark complete'} onPress={() => void complete(item)} disabled={busyId !== undefined} /> : null}</Card>} />;
}
