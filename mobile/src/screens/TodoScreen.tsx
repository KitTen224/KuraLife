import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import { ApiError, api, userFacingError } from '../api/client';
import type { Todo } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import { Card, Field, LoadingState, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
import { formatDate } from '../utils/format';
import { colors, styles } from '../theme';
import { syncAfterFirstTodoSave } from '../notifications/device';

type TodoView = 'all' | 'overdue' | 'due_soon' | 'completed';

const importanceRank: Record<string, number> = { high: 0, medium: 1, low: 2, unknown: 3 };

function priorityRank(todo: Todo) {
  if (todo.status_code === 'completed') return 3;
  if (todo.due_at && todo.due_at < new Date().toISOString().slice(0, 10)) return 0;
  if (todo.due_at) return 1;
  return 2;
}

export function TodoScreen() {
  const { token, user, signOut } = useAuth();
  const [view, setView] = useState<TodoView>('all');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [editingId, setEditingId] = useState<number>();
  const [editingTitle, setEditingTitle] = useState('');
  const [editingDueAt, setEditingDueAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<number>();
  const [error, setError] = useState<string>();

  const load = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(undefined);
    try {
      setTodos((await api.todos.list(token, view, 'due_at_asc')).todos);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [signOut, token, view]);

  useEffect(() => { void load(); }, [load]);

  const orderedTodos = useMemo(() => [...todos].sort((a, b) => priorityRank(a) - priorityRank(b) || (importanceRank[a.importance_code] ?? 3) - (importanceRank[b.importance_code] ?? 3) || (a.due_at || '9999-12-31').localeCompare(b.due_at || '9999-12-31')), [todos]);

  const createTodo = async () => {
    if (!token || !title.trim()) return;
    if (dueAt && !/^\d{4}-\d{2}-\d{2}$/.test(dueAt)) { setError('Due date must use YYYY-MM-DD.'); return; }
    setError(undefined);
    try {
      await api.todos.create(token, { title: title.trim(), due_at: dueAt || null });
      if (user?.user_id) void syncAfterFirstTodoSave(token, user.user_id);
      setTitle(''); setDueAt(''); setShowCreate(false); await load(true);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason));
    }
  };

  const complete = async (todo: Todo) => {
    if (!token) return;
    setBusyId(todo.todo_id); setError(undefined);
    try { await api.todos.complete(token, todo.todo_id); await load(true); }
    catch (reason) { if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason)); }
    finally { setBusyId(undefined); }
  };

  const beginEdit = (todo: Todo) => { setEditingId(todo.todo_id); setEditingTitle(todo.title); setEditingDueAt(todo.due_at || ''); setError(undefined); };
  const saveEdit = async () => {
    if (!token || editingId === undefined || !editingTitle.trim()) return;
    if (editingDueAt && !/^\d{4}-\d{2}-\d{2}$/.test(editingDueAt)) { setError('Due date must use YYYY-MM-DD.'); return; }
    setBusyId(editingId); setError(undefined);
    try { await api.todos.update(token, editingId, { title: editingTitle.trim(), due_at: editingDueAt || null }); setEditingId(undefined); await load(true); }
    catch (reason) { if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason)); }
    finally { setBusyId(undefined); }
  };

  const performDelete = async (todo: Todo) => {
    if (!token) return;
    setBusyId(todo.todo_id); setError(undefined);
    try { await api.todos.delete(token, todo.todo_id); await load(true); }
    catch (reason) { if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason)); }
    finally { setBusyId(undefined); }
  };

  const deleteTodo = (todo: Todo) => Alert.alert('Delete this ToDo?', todo.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void performDelete(todo) }]);

  if (loading && todos.length === 0) return <LoadingState label="Loading ToDos…" />;

  return <FlatList style={styles.screen} contentContainerStyle={styles.content} data={orderedTodos} keyExtractor={(item) => String(item.todo_id)} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />} ListHeaderComponent={<View style={{ gap: 14 }}><View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}><View style={{ flex: 1 }}><Text style={styles.title}>ToDo</Text><Text style={styles.subtitle}>Manage the tasks you need to handle, starting with the most urgent.</Text></View><SecondaryButton label="＋ Add" onPress={() => setShowCreate((current) => !current)} active={showCreate} /></View>{error ? <Text style={styles.error}>{error}</Text> : null}<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{([['all', 'To handle'], ['overdue', 'Overdue'], ['due_soon', 'Due soon'], ['completed', 'Completed']] as const).map(([key, label]) => <SecondaryButton key={key} label={label} active={view === key} onPress={() => setView(key)} />)}</View>{showCreate ? <Card><Text style={{ color: colors.ink, fontWeight: '700' }}>Add manual ToDo</Text><Field label="Title" value={title} onChangeText={setTitle} autoCapitalize="sentences" placeholder="e.g. Renew residence card" /><Field label="Due date (optional)" value={dueAt} onChangeText={setDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" /><View style={{ flexDirection: 'row', gap: 8 }}><PrimaryButton label="Save ToDo" onPress={() => void createTodo()} disabled={!title.trim()} /><SecondaryButton label="Cancel" onPress={() => { setShowCreate(false); setTitle(''); setDueAt(''); }} /></View></Card> : null}</View>} ListEmptyComponent={<StateMessage message={view === 'completed' ? 'No completed ToDos yet.' : 'No ToDos need your attention in this view.'} actionLabel="＋ Add ToDo" onAction={() => setShowCreate(true)} />} renderItem={({ item }) => <Card><View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between' }}><View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700' }}>{item.title}</Text><Text style={styles.muted}>{item.due_at ? `Due ${formatDate(item.due_at)}` : 'Due date not confirmed'}</Text><Text style={{ color: item.status_code === 'completed' ? colors.success : priorityRank(item) === 0 ? colors.danger : colors.primary, fontWeight: '700' }}>{item.status_code === 'completed' ? 'Completed' : priorityRank(item) === 0 ? 'Overdue' : item.importance_code}</Text></View></View>{editingId === item.todo_id ? <View style={{ gap: 8 }}><Field label="Title" value={editingTitle} onChangeText={setEditingTitle} autoCapitalize="sentences" /><Field label="Due date" value={editingDueAt} onChangeText={setEditingDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" /><View style={{ flexDirection: 'row', gap: 8 }}><PrimaryButton label={busyId === item.todo_id ? 'Saving…' : 'Save changes'} onPress={() => void saveEdit()} disabled={busyId !== undefined || !editingTitle.trim()} /><SecondaryButton label="Cancel" onPress={() => setEditingId(undefined)} disabled={busyId !== undefined} /></View></View> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{item.status_code === 'open' ? <PrimaryButton label={busyId === item.todo_id ? 'Saving…' : 'Mark complete'} onPress={() => void complete(item)} disabled={busyId !== undefined} /> : null}<SecondaryButton label="Edit" onPress={() => beginEdit(item)} disabled={busyId !== undefined} /><SecondaryButton label="Delete" onPress={() => deleteTodo(item)} disabled={busyId !== undefined} /></View>}</Card>} />;
}
