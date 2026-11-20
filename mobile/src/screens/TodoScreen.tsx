import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { ApiError, api, userFacingError } from '../api/client';
import type { TaskPlan, Todo } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import { Card, Field, LoadingState, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
import { formatDate } from '../utils/format';
import { colors, styles } from '../theme';
import { syncAfterFirstTodoSave } from '../notifications/device';
import { todoNotificationStatusLabel } from '../notifications/todoNotificationStatus';
import {
  buildTodoReminderPayload,
  canConfigureTodoReminder,
  initialTodoReminderLeadDays,
  TODO_REMINDER_LEAD_DAY_OPTIONS,
  toggleTodoReminderLeadDay,
  type TodoReminderLeadDay,
} from '../notifications/todoReminderSettings';
import { buildTodoListEntries, type TodoListEntry } from '../todo/todoHierarchy';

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
  const [taskPlans, setTaskPlans] = useState<TaskPlan[]>([]);
  const [collapsedPlans, setCollapsedPlans] = useState<Set<number>>(() => new Set());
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
  const [actionTodo, setActionTodo] = useState<{ todo: Todo; canSetReminder: boolean }>();
  const [reminderTodo, setReminderTodo] = useState<Todo>();
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderLeadDays, setReminderLeadDays] = useState<TodoReminderLeadDay[]>([3, 1]);
  const [reminderError, setReminderError] = useState<string>();

  const load = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(undefined);
    try {
      const { todos: listedTodos } = await api.todos.list(token, view, 'due_at_asc');
      setTodos(listedTodos);

      const planIds = [...new Set(listedTodos.map((todo) => todo.task_plan_id).filter((id): id is number => id !== null))];
      const planResults = await Promise.allSettled(planIds.map((id) => api.taskPlans.get(token, id)));
      const loadedPlans: TaskPlan[] = [];
      let detailsUnavailable = false;
      for (const result of planResults) {
        if (result.status === 'fulfilled') loadedPlans.push(result.value.task_plan);
        else if (result.reason instanceof ApiError && result.reason.status === 401) {
          await signOut();
          return;
        } else detailsUnavailable = true;
      }
      setTaskPlans(loadedPlans);
      if (detailsUnavailable) setError('Some task plan details could not be loaded. Their ToDos remain available below.');
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [signOut, token, view]);

  useEffect(() => { void load(); }, [load]);

  const orderedTodos = useMemo(() => [...todos].sort((a, b) => priorityRank(a) - priorityRank(b) || (importanceRank[a.importance_code] ?? 3) - (importanceRank[b.importance_code] ?? 3) || (a.due_at || '9999-12-31').localeCompare(b.due_at || '9999-12-31')), [todos]);
  const entries = useMemo(() => buildTodoListEntries(orderedTodos, taskPlans), [orderedTodos, taskPlans]);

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
    if (!token || todo.status_code !== 'open') return;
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

  const beginReminderSettings = (todo: Todo) => {
    if (!canConfigureTodoReminder(todo)) return;
    setReminderTodo(todo);
    setReminderEnabled(todo.notification.enabled);
    setReminderLeadDays(initialTodoReminderLeadDays(todo.notification.lead_days));
    setReminderError(undefined);
  };

  const saveReminderSettings = async () => {
    if (!token || !reminderTodo || !canConfigureTodoReminder(reminderTodo)) return;
    const todoId = reminderTodo.todo_id;
    setBusyId(todoId);
    setReminderError(undefined);
    try {
      await api.todos.update(token, todoId, {
        notification: buildTodoReminderPayload(reminderEnabled, reminderLeadDays),
      });
      await load(true);
      setReminderTodo(undefined);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setReminderError(userFacingError(reason));
    } finally {
      setBusyId(undefined);
    }
  };

  const performDelete = async (todo: Todo) => {
    if (!token) return;
    setBusyId(todo.todo_id); setError(undefined);
    try { await api.todos.delete(token, todo.todo_id); await load(true); }
    catch (reason) { if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason)); }
    finally { setBusyId(undefined); }
  };

  const deleteTodo = (todo: Todo) => Alert.alert('Delete this ToDo?', todo.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void performDelete(todo) }]);

  const showTodoActions = (todo: Todo, canSetReminder: boolean) => setActionTodo({ todo, canSetReminder });

  const chooseTodoAction = (action: 'edit' | 'reminder' | 'delete') => {
    if (!actionTodo) return;
    const { todo } = actionTodo;
    setActionTodo(undefined);
    if (action === 'edit') beginEdit(todo);
    else if (action === 'reminder') beginReminderSettings(todo);
    else deleteTodo(todo);
  };

  const renderTodoLine = (todo: Todo, options: { isGoal?: boolean; isContext?: boolean } = {}) => {
    const isOpen = todo.status_code === 'open';
    const isOverdue = isOpen && priorityRank(todo) === 0;
    const canSetReminder = canConfigureTodoReminder(todo);
    const isEditing = editingId === todo.todo_id;
    const statusLabel = isOpen ? (isOverdue ? 'Overdue' : 'Open') : 'Completed';
    return <View key={todo.todo_id} style={[
      todoRowStyles.row,
      options.isContext && todoRowStyles.contextRow,
    ]}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[
          todoRowStyles.stateMark,
          isOpen ? { borderColor: isOverdue ? colors.danger : colors.primary } : { backgroundColor: colors.success, borderColor: colors.success },
        ]}>
          {!isOpen ? <Text style={{ color: colors.white, fontSize: 12, fontWeight: '800' }}>✓</Text> : null}
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 }}>
            {options.isGoal ? <Text style={todoRowStyles.roleLabel}>GOAL</Text> : null}
            {options.isContext ? <Text style={todoRowStyles.contextLabel}>Outside this filter</Text> : null}
            <Text style={[todoRowStyles.title, !isOpen && todoRowStyles.completedTitle]}>{todo.title}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Text style={todoRowStyles.meta}>{todo.due_at ? `Due ${formatDate(todo.due_at)}` : 'No due date'}</Text>
            <Text style={[todoRowStyles.metaDot, isOverdue ? { color: colors.danger } : null]}>· {statusLabel}</Text>
            <Text style={todoRowStyles.importanceChip}>{todo.importance_code === 'unknown' ? 'Priority unset' : `${todo.importance_code === 'high' ? 'High' : todo.importance_code === 'medium' ? 'Medium' : 'Low'} priority`}</Text>
            {canSetReminder ? <Text style={todoRowStyles.meta}>{todoNotificationStatusLabel(todo.notification.enabled)}</Text> : null}
          </View>
        </View>
      </View>

      {isEditing && !options.isContext ? <View style={todoRowStyles.editForm}>
        <Field label="Title" value={editingTitle} onChangeText={setEditingTitle} autoCapitalize="sentences" />
        <Field label="Due date" value={editingDueAt} onChangeText={setEditingDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <PrimaryButton label={busyId === todo.todo_id ? 'Saving…' : 'Save changes'} onPress={() => void saveEdit()} disabled={busyId !== undefined || !editingTitle.trim()} />
          <SecondaryButton label="Cancel" onPress={() => setEditingId(undefined)} disabled={busyId !== undefined} />
        </View>
      </View> : null}

      {!isEditing && !options.isContext ? <View style={todoRowStyles.actions}>
        {isOpen ? <PrimaryButton label={busyId === todo.todo_id ? 'Saving…' : 'Complete'} onPress={() => void complete(todo)} disabled={busyId !== undefined} /> : null}
        <SecondaryButton label="More" onPress={() => showTodoActions(todo, canSetReminder)} disabled={busyId !== undefined} />
      </View> : null}
    </View>;
  };

  const renderPlan = (entry: Extract<TodoListEntry, { kind: 'task_plan' }>) => {
    const plan = entry.plan;
    const isCollapsed = collapsedPlans.has(entry.taskPlanId);
    const visibleIds = new Set(entry.visibleTodoIds);
    const goal = plan?.goal ?? entry.fallbackTodos.find((todo) => todo.role === 'goal') ?? null;
    const subtasks = plan ? plan.subtasks : entry.fallbackTodos.filter((todo) => todo.role === 'subtask');
    const visibleSubtasks = subtasks.filter((todo) => visibleIds.has(todo.todo_id));
    const progress = plan?.progress;
    const percent = progress && progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;
    const planTitle = plan?.title ?? 'Task plan';
    return <Card key={entry.key}>
      <View style={todoRowStyles.planHeading}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={todoRowStyles.planEyebrow}>TASK PLAN</Text>
          <Text style={todoRowStyles.planTitle}>{planTitle}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${isCollapsed ? 'Expand' : 'Collapse'} ${planTitle}`}
          accessibilityHint="Shows or hides this goal and its subtasks"
          accessibilityState={{ expanded: !isCollapsed }}
          onPress={() => setCollapsedPlans((current) => {
            const next = new Set(current);
            if (next.has(entry.taskPlanId)) next.delete(entry.taskPlanId); else next.add(entry.taskPlanId);
            return next;
          })}
          style={todoRowStyles.disclosureButton}
        >
          <Text style={todoRowStyles.disclosureText}>{isCollapsed ? '＋' : '−'}</Text>
        </Pressable>
      </View>

      {progress ? <View style={todoRowStyles.progressBlock}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Text style={todoRowStyles.progressLabel}>Subtask progress</Text>
          <Text style={todoRowStyles.progressCount}>
            {progress.total === 0 ? 'No subtasks' : `${progress.completed} of ${progress.total} done`}
          </Text>
        </View>
        {progress.total > 0 ? <View
          accessibilityRole="progressbar"
          accessibilityLabel={`${planTitle} subtask progress`}
          accessibilityValue={{ min: 0, max: progress.total, now: progress.completed }}
          style={todoRowStyles.progressTrack}
        ><View style={[todoRowStyles.progressFill, { width: `${percent}%` }]} /></View> : null}
      </View> : <Text style={todoRowStyles.unavailableProgress}>Progress unavailable</Text>}

      {!isCollapsed ? <View style={todoRowStyles.planBody}>
        {goal ? renderTodoLine(goal, { isGoal: true, isContext: !visibleIds.has(goal.todo_id) }) : null}
        {visibleSubtasks.length > 0 ? <View style={todoRowStyles.children}>
          <Text style={todoRowStyles.childrenLabel}>SUBTASKS</Text>
          {visibleSubtasks.map((todo) => renderTodoLine(todo))}
        </View> : <Text style={todoRowStyles.noVisibleChildren}>No subtasks in this view.</Text>}
      </View> : null}
    </Card>;
  };

  if (loading && todos.length === 0) return <LoadingState label="Loading ToDos…" />;

  return <>
    <FlatList<TodoListEntry>
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: 32 }]}
      data={entries}
      keyExtractor={(item) => item.key}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      ListHeaderComponent={<View style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.title}>ToDo</Text>
            <Text style={styles.subtitle}>Pick up where your goals need you.</Text>
          </View>
          <SecondaryButton label="＋ Add" onPress={() => setShowCreate((current) => !current)} active={showCreate} />
        </View>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
          {([['all', 'Open'], ['overdue', 'Overdue'], ['due_soon', 'Due soon'], ['completed', 'Completed']] as const).map(([key, label]) =>
            <SecondaryButton key={key} label={label} active={view === key} onPress={() => setView(key)} />,
          )}
        </ScrollView>
        {showCreate ? <Card>
          <Text style={{ color: colors.ink, fontWeight: '700' }}>Add a task</Text>
          <Field label="Title" value={title} onChangeText={setTitle} autoCapitalize="sentences" placeholder="e.g. Renew residence card" />
          <Field label="Due date (optional)" value={dueAt} onChangeText={setDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <PrimaryButton label="Save task" onPress={() => void createTodo()} disabled={!title.trim()} />
            <SecondaryButton label="Cancel" onPress={() => { setShowCreate(false); setTitle(''); setDueAt(''); }} />
          </View>
        </Card> : null}
      </View>}
      ListEmptyComponent={<StateMessage message={view === 'completed' ? 'Completed tasks will appear here.' : 'No tasks need your attention in this view.'} actionLabel="＋ Add task" onAction={() => setShowCreate(true)} />}
      renderItem={({ item }) => item.kind === 'task_plan'
        ? renderPlan(item)
        : <Card key={item.key}>{renderTodoLine(item.todo)}</Card>}
    />

    <Modal
      visible={actionTodo !== undefined}
      transparent
      animationType="fade"
      onRequestClose={() => setActionTodo(undefined)}
    >
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(15, 23, 42, 0.48)' }}>
        <Card>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' }}>
            <Text style={{ color: colors.ink, flex: 1, fontSize: 18, fontWeight: '700' }}>{actionTodo?.todo.title}</Text>
            <SecondaryButton label="Close" onPress={() => setActionTodo(undefined)} />
          </View>
          <Text style={styles.muted}>Choose an action</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <SecondaryButton label="Edit" onPress={() => chooseTodoAction('edit')} />
            {actionTodo?.canSetReminder ? <SecondaryButton label="Reminder settings" onPress={() => chooseTodoAction('reminder')} /> : null}
            <SecondaryButton label="Delete" onPress={() => chooseTodoAction('delete')} />
          </View>
        </Card>
      </View>
    </Modal>

    <Modal
      visible={reminderTodo !== undefined}
      transparent
      animationType="fade"
      onRequestClose={() => { if (busyId === undefined) setReminderTodo(undefined); }}
    >
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(15, 23, 42, 0.48)' }}>
        <Card>
          <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '700' }}>Reminder settings</Text>
          <Text style={styles.muted}>{reminderTodo?.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
            <Text style={{ color: colors.ink, fontWeight: '600' }}>Reminders enabled</Text>
            <Switch
              accessibilityLabel="Enable reminders for this ToDo"
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              disabled={busyId !== undefined}
            />
          </View>
          <Text style={{ color: colors.ink, fontWeight: '600' }}>Remind me</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TODO_REMINDER_LEAD_DAY_OPTIONS.map((day) => <SecondaryButton
              key={day}
              label={`${day} day${day === 1 ? '' : 's'} before`}
              active={reminderLeadDays.includes(day)}
              onPress={() => setReminderLeadDays((current) => toggleTodoReminderLeadDay(current, day))}
              disabled={busyId !== undefined}
            />)}
          </View>
          <Text style={styles.muted}>Selected reminders are scheduled for 09:00 JST.</Text>
          {reminderError ? <Text accessibilityRole="alert" style={styles.error}>{reminderError}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <PrimaryButton label={busyId === reminderTodo?.todo_id ? 'Saving…' : 'Save reminders'} onPress={() => void saveReminderSettings()} disabled={busyId !== undefined} />
            <SecondaryButton label="Cancel" onPress={() => setReminderTodo(undefined)} disabled={busyId !== undefined} />
          </View>
        </Card>
      </View>
    </Modal>
  </>;
}

const todoRowStyles = StyleSheet.create({
  row: { gap: 11, paddingVertical: 12 },
  contextRow: { opacity: 0.68 },
  stateMark: { alignItems: 'center', borderRadius: 10, borderWidth: 1.5, height: 20, justifyContent: 'center', marginTop: 2, width: 20 },
  title: { color: colors.ink, flexShrink: 1, fontSize: 16, fontWeight: '700', lineHeight: 22 },
  completedTitle: { color: colors.muted, textDecorationLine: 'line-through' },
  roleLabel: { color: colors.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  contextLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  metaDot: { color: colors.muted, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  importanceChip: { backgroundColor: colors.canvas, borderRadius: 5, color: colors.ink, fontSize: 11, fontWeight: '600', overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 2 },
  actions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: 32 },
  editForm: { gap: 8, marginLeft: 32, paddingTop: 2 },
  planHeading: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  planEyebrow: { color: colors.muted, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  planTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', lineHeight: 23 },
  disclosureButton: { alignItems: 'center', borderColor: colors.line, borderRadius: 11, borderWidth: 1, height: 44, justifyContent: 'center', width: 44 },
  disclosureText: { color: colors.primaryDark, fontSize: 20, fontWeight: '700' },
  progressBlock: { gap: 8, paddingTop: 3 },
  progressLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' as const },
  progressCount: { color: colors.ink, fontSize: 12, fontWeight: '700' as const },
  progressTrack: { backgroundColor: colors.line, borderRadius: 4, height: 7, overflow: 'hidden' },
  progressFill: { backgroundColor: colors.primary, borderRadius: 4, height: '100%' },
  unavailableProgress: { color: colors.muted, fontSize: 12, fontStyle: 'italic' },
  planBody: { gap: 4, paddingTop: 6 },
  children: { borderLeftColor: colors.line, borderLeftWidth: 1, gap: 2, marginLeft: 11, paddingLeft: 12 },
  childrenLabel: { color: colors.muted, fontSize: 10, fontWeight: '700', letterSpacing: 0.8, paddingVertical: 3 },
  noVisibleChildren: { color: colors.muted, fontSize: 12, paddingLeft: 32, paddingVertical: 8 },
});
