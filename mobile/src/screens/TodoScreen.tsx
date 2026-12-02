import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, api, userFacingError } from '../api/client';
import type { TaskPlan, Todo } from '../api/contracts';
import { useAuth } from '../auth/AuthContext';
import { Field, LoadingState, StateMessage } from '../components/Ui';
import { formatDate } from '../utils/format';
import { styles } from '../theme';
import { syncAfterFirstTodoSave } from '../notifications/device';
import {
  buildTodoReminderPayload,
  canConfigureTodoReminder,
  initialTodoReminderLeadDays,
  TODO_REMINDER_LEAD_DAY_OPTIONS,
  toggleTodoReminderLeadDay,
  type TodoReminderLeadDay,
} from '../notifications/todoReminderSettings';
import { buildTodoListEntries, type TodoListEntry } from '../todo/todoHierarchy';
import { useUiLanguage } from '../localization/UiLanguageContext';

type TodoView = 'all' | 'overdue' | 'due_soon' | 'completed';

const todoColors = {
  blue: '#1A73E8', blueDeep: '#0862D8', blueLight: '#EFF6FF', blueLine: '#E1EAF5',
  canvas: '#F3F8FE', ink: '#12213F', muted: '#526483', white: '#FFFFFF',
  high: '#CF2734', highBg: '#FDE8EB', medium: '#C67600', mediumBg: '#FFF0D9',
  low: '#145FCC', lowBg: '#E3EEFF', success: '#177F4A',
};

function TodoCard({ children }: { children: React.ReactNode }) {
  return <View style={todoScreenStyles.card}>{children}</View>;
}

function TodoPrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [todoScreenStyles.primaryButton, disabled && todoScreenStyles.disabledButton, pressed && !disabled && todoScreenStyles.pressedButton]}>
    <Text style={todoScreenStyles.primaryButtonText}>{label}</Text>
  </Pressable>;
}

function TodoSecondaryButton({ label, onPress, disabled = false, active = false }: { label: string; onPress: () => void; disabled?: boolean; active?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected: active }} disabled={disabled} onPress={onPress} style={({ pressed }) => [todoScreenStyles.secondaryButton, active && todoScreenStyles.secondaryButtonActive, disabled && todoScreenStyles.disabledButton, pressed && !disabled && todoScreenStyles.pressedButton]}>
    <Text style={[todoScreenStyles.secondaryButtonText, active && todoScreenStyles.secondaryButtonTextActive]}>{label}</Text>
  </Pressable>;
}

type TodoActionIcon = 'reminder' | 'edit' | 'delete';

function TodoActionGlyph({ kind, color, active = false }: { kind: TodoActionIcon; color: string; active?: boolean }) {
  if (kind === 'reminder') return <View accessible={false} style={todoActionIconStyles.canvas}>
    <View style={[todoActionIconStyles.bell, { backgroundColor: active ? todoColors.blueLight : 'transparent', borderColor: color }]} />
    <View style={[todoActionIconStyles.bellBase, { backgroundColor: color }]} />
    <View style={[todoActionIconStyles.bellClapper, { backgroundColor: color }]} />
  </View>;
  if (kind === 'edit') return <View accessible={false} style={todoActionIconStyles.canvas}>
    <View style={[todoActionIconStyles.pencil, { backgroundColor: color }]} />
    <View style={[todoActionIconStyles.pencilTip, { borderTopColor: color }]} />
  </View>;
  return <View accessible={false} style={todoActionIconStyles.canvas}>
    <View style={[todoActionIconStyles.binRim, { backgroundColor: color }]} />
    <View style={[todoActionIconStyles.binHandle, { backgroundColor: color }]} />
    <View style={[todoActionIconStyles.bin, { borderColor: color }]}>
      <View style={[todoActionIconStyles.binLine, { backgroundColor: color }]} />
      <View style={[todoActionIconStyles.binLine, { backgroundColor: color }]} />
    </View>
  </View>;
}

function TodoIconButton({ kind, label, caption, onPress, disabled = false, active = false }: { kind: TodoActionIcon; label: string; caption: string; onPress: () => void; disabled?: boolean; active?: boolean }) {
  const color = disabled ? '#91A0B4' : kind === 'delete' ? todoColors.high : todoColors.blue;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected: active }} disabled={disabled} onPress={onPress} style={({ pressed }) => [todoRowStyles.iconButton, kind === 'reminder' && todoRowStyles.reminderIconButton, kind === 'delete' && todoRowStyles.deleteIconButton, active && todoRowStyles.activeReminderButton, disabled && todoScreenStyles.disabledButton, pressed && !disabled && todoScreenStyles.pressedButton]}>
    <TodoActionGlyph kind={kind} color={color} active={active && !disabled} />
    <Text style={[todoRowStyles.iconCaption, kind === 'delete' && todoRowStyles.deleteIconCaption, disabled && todoRowStyles.disabledIconCaption]}>{caption}</Text>
  </Pressable>;
}

const importanceRank: Record<string, number> = { high: 0, medium: 1, low: 2, unknown: 3 };

function priorityRank(todo: Todo) {
  if (todo.status_code === 'completed') return 3;
  if (todo.due_at && todo.due_at < new Date().toISOString().slice(0, 10)) return 0;
  if (todo.due_at) return 1;
  return 2;
}

export function TodoScreen() {
  const { t } = useUiLanguage();
  const { token, user, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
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
      if (detailsUnavailable) setError(t('taskPlanDetailsUnavailable'));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut(); else setError(userFacingError(reason));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [signOut, t, token, view]);

  useEffect(() => { void load(); }, [load]);

  const orderedTodos = useMemo(() => [...todos].sort((a, b) => priorityRank(a) - priorityRank(b) || (importanceRank[a.importance_code] ?? 3) - (importanceRank[b.importance_code] ?? 3) || (a.due_at || '9999-12-31').localeCompare(b.due_at || '9999-12-31')), [todos]);
  const entries = useMemo(() => buildTodoListEntries(orderedTodos, taskPlans), [orderedTodos, taskPlans]);

  const createTodo = async () => {
    if (!token || !title.trim()) return;
    if (dueAt && !/^\d{4}-\d{2}-\d{2}$/.test(dueAt)) { setError(t('dateFormatError')); return; }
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
    if (editingDueAt && !/^\d{4}-\d{2}-\d{2}$/.test(editingDueAt)) { setError(t('dateFormatError')); return; }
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

  const deleteTodo = (todo: Todo) => Alert.alert(t('deleteThisTask'), todo.title, [{ text: t('cancel'), style: 'cancel' }, { text: t('delete'), style: 'destructive', onPress: () => void performDelete(todo) }]);

  const renderTodoLine = (todo: Todo, options: { isGoal?: boolean; isContext?: boolean; isSubtask?: boolean } = {}) => {
    const isOpen = todo.status_code === 'open';
    const isOverdue = isOpen && priorityRank(todo) === 0;
    const canSetReminder = canConfigureTodoReminder(todo);
    const isEditing = editingId === todo.todo_id;
    const statusLabel = isOpen ? (isOverdue ? t('overdue') : t('open')) : t('completed');
    return <View key={todo.todo_id} style={[
      todoRowStyles.row,
      options.isGoal && todoRowStyles.goalRow,
      options.isSubtask && todoRowStyles.subtaskRow,
      options.isContext && todoRowStyles.contextRow,
    ]}>
      <View style={todoRowStyles.taskMain}>
        {options.isGoal || options.isContext ? <View style={todoRowStyles.taskLabels}>
          {options.isGoal ? <Text style={todoRowStyles.roleLabel}>{t('goal')}</Text> : null}
          {options.isContext ? <Text style={todoRowStyles.contextLabel}>{t('outsideFilter')}</Text> : null}
        </View> : null}
        <View style={todoRowStyles.titleLine}>
          <Text style={[todoRowStyles.title, !isOpen && todoRowStyles.completedTitle]}>{todo.title}</Text>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={isOpen ? t('completeTask', { title: todo.title }) : t('completedTask', { title: todo.title })}
            accessibilityState={{ checked: !isOpen, disabled: !isOpen || options.isContext || busyId !== undefined }}
            disabled={!isOpen || options.isContext || busyId !== undefined}
            onPress={() => void complete(todo)}
            style={todoRowStyles.checkboxTarget}
          >
            <View style={[
              todoRowStyles.stateMark,
              isOpen ? { borderColor: isOverdue ? todoColors.high : todoColors.blue } : { backgroundColor: todoColors.success, borderColor: todoColors.success },
            ]}>
              {!isOpen ? <Text style={{ color: todoColors.white, fontSize: 12, fontWeight: '800' }}>✓</Text> : null}
            </View>
          </Pressable>
        </View>
        <View style={todoRowStyles.taskContent}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            {todo.due_at ? <Text style={todoRowStyles.dateChip}>{t('duePrefix', { date: formatDate(todo.due_at) })}</Text> : <Text style={todoRowStyles.meta}>{t('noDueDate')}</Text>}
            <Text style={[todoRowStyles.metaDot, isOverdue ? { color: todoColors.high } : !isOpen ? { color: todoColors.success } : null]}>· {statusLabel}</Text>
            <Text style={[todoRowStyles.importanceChip, todo.importance_code === 'high' ? todoRowStyles.highChip : todo.importance_code === 'medium' ? todoRowStyles.mediumChip : todo.importance_code === 'low' ? todoRowStyles.lowChip : todoRowStyles.unknownChip]}>{todo.importance_code === 'unknown' ? t('priorityUnknown') : todo.importance_code === 'high' ? t('priorityHigh') : todo.importance_code === 'medium' ? t('priorityMedium') : t('priorityLow')}</Text>
          </View>
        </View>
      </View>

      {isEditing && !options.isContext ? <View style={todoRowStyles.editForm}>
        <Field label={t('title')} value={editingTitle} onChangeText={setEditingTitle} autoCapitalize="sentences" />
        <Field label={t('dueDate')} value={editingDueAt} onChangeText={setEditingDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <TodoPrimaryButton label={busyId === todo.todo_id ? t('saving') : t('saveChanges')} onPress={() => void saveEdit()} disabled={busyId !== undefined || !editingTitle.trim()} />
          <TodoSecondaryButton label={t('cancel')} onPress={() => setEditingId(undefined)} disabled={busyId !== undefined} />
        </View>
      </View> : null}

      {!isEditing && !options.isContext ? <View style={todoRowStyles.actions}>
        <TodoIconButton kind="reminder" label={canSetReminder ? todo.notification.enabled ? t('remindersOnFor', { title: todo.title }) : t('remindersOffFor', { title: todo.title }) : t('reminderUnavailableFor', { title: todo.title })} caption={t('remind')} onPress={() => beginReminderSettings(todo)} disabled={!canSetReminder || busyId !== undefined} active={canSetReminder && todo.notification.enabled} />
        <TodoIconButton kind="edit" label={t('editTask', { title: todo.title })} caption={t('edit')} onPress={() => beginEdit(todo)} disabled={busyId !== undefined} />
        <TodoIconButton kind="delete" label={t('deleteTask', { title: todo.title })} caption={t('delete')} onPress={() => deleteTodo(todo)} disabled={busyId !== undefined} />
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
    const planTitle = goal?.title ?? plan?.title ?? t('taskPlan');
    const progressStatus = !progress ? 'unavailable' : progress.total === 0 ? 'none' : progress.completed === progress.total ? 'completed' : 'in_progress';
    const progressStatusLabel = progressStatus === 'unavailable' ? t('progressUnavailable') : progressStatus === 'none' ? t('noSubtasks') : progressStatus === 'completed' ? t('completed') : t('inProgress');
    return <TodoCard key={entry.key}>
      <View style={todoRowStyles.planHeading}>
        <View style={[todoRowStyles.planStatus, progressStatus === 'completed' && todoRowStyles.planStatusDone]}>
          <View style={[todoRowStyles.planStatusDot, progressStatus === 'completed' && todoRowStyles.planStatusDotDone]} />
          <Text style={[todoRowStyles.planStatusText, progressStatus === 'completed' && todoRowStyles.planStatusTextDone]}>{progressStatusLabel}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isCollapsed ? t('expandGoal', { title: planTitle }) : t('collapseGoal', { title: planTitle })}
          accessibilityHint={t('goalSubtaskHint')}
          accessibilityState={{ expanded: !isCollapsed }}
          onPress={() => setCollapsedPlans((current) => {
            const next = new Set(current);
            if (next.has(entry.taskPlanId)) next.delete(entry.taskPlanId); else next.add(entry.taskPlanId);
            return next;
          })}
          style={todoRowStyles.disclosureButton}
        >
          <Text style={todoRowStyles.disclosureText}>{isCollapsed ? '⌄' : '⌃'}</Text>
        </Pressable>
      </View>

      {progress ? <View style={todoRowStyles.progressBlock}>
        {goal ? renderTodoLine(goal, { isGoal: true, isContext: !visibleIds.has(goal.todo_id) }) : <Text style={todoRowStyles.planTitle}>{planTitle}</Text>}
        <View style={todoRowStyles.progressSummary}>
          <Text style={todoRowStyles.progressCount}>
            {progress.total === 0 ? t('noSubtasksYet') : t('subtaskProgressCount', { completed: progress.completed, total: progress.total })}
          </Text>
          {progress.total > 0 ? <Text style={todoRowStyles.progressPercent}>{percent}%</Text> : null}
        </View>
        {progress.total > 0 ? <View
          accessibilityRole="progressbar"
          accessibilityLabel={t('subtaskProgress', { title: planTitle })}
          accessibilityValue={{ min: 0, max: progress.total, now: progress.completed }}
          style={todoRowStyles.progressTrack}
        ><View style={[todoRowStyles.progressFill, { width: `${percent}%` }]} /></View> : null}
      </View> : <View style={todoRowStyles.unavailableBlock}>
        {goal ? renderTodoLine(goal, { isGoal: true, isContext: !visibleIds.has(goal.todo_id) }) : null}
        {!goal ? <Text style={todoRowStyles.planTitle}>{planTitle}</Text> : null}
        <Text style={todoRowStyles.unavailableProgress}>{t('progressUnavailable')}</Text>
      </View>}

      {!isCollapsed ? <View style={todoRowStyles.planBody}>
        {visibleSubtasks.length > 0 ? <View style={todoRowStyles.children}>
          <View style={todoRowStyles.childrenHeading}>
            <Text style={todoRowStyles.childrenLabel}>{t('subtasksCount', { count: visibleSubtasks.length })}</Text>
            <View style={todoRowStyles.childrenRule} />
          </View>
          {visibleSubtasks.map((todo) => renderTodoLine(todo, { isSubtask: true }))}
        </View> : <Text style={todoRowStyles.noVisibleChildren}>{t('noSubtasksInView')}</Text>}
      </View> : null}
    </TodoCard>;
  };

  if (loading && todos.length === 0) return <LoadingState label={t('loadingTasks')} />;

  return <>
    <StatusBar style={focused ? 'light' : 'dark'} />
    <FlatList<TodoListEntry>
      style={[styles.screen, todoScreenStyles.screen]}
      contentContainerStyle={[styles.content, todoScreenStyles.content, { paddingBottom: Math.max(32, insets.bottom + 16) }]}
      data={entries}
      keyExtractor={(item) => item.key}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      ListHeaderComponent={<View style={todoScreenStyles.headerStack}>
        <View style={[todoScreenStyles.header, { paddingTop: insets.top + 14 }]}>
          <View pointerEvents="none" style={todoScreenStyles.headerWaves}>
            <View style={todoScreenStyles.waveHighlight} />
            <View style={todoScreenStyles.waveMid} />
            <View style={todoScreenStyles.waveFront} />
          </View>
          <View style={todoScreenStyles.headerRow}>
            <View style={todoScreenStyles.headerCopy}>
              <Text accessibilityRole="header" style={todoScreenStyles.screenTitle}>{t('todoTab')}</Text>
              <Text style={todoScreenStyles.screenSubtitle}>{t('todoSubtitle')}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showCreate }} onPress={() => setShowCreate((current) => !current)} style={({ pressed }) => [todoScreenStyles.addButton, showCreate && todoScreenStyles.addButtonActive, pressed && todoScreenStyles.pressedButton]}>
              <Text style={[todoScreenStyles.addButtonText, showCreate && todoScreenStyles.addButtonTextActive]}>＋ {t('add')}</Text>
            </Pressable>
          </View>
        </View>
        {error ? <Text accessibilityRole="alert" style={todoScreenStyles.error}>{error}</Text> : null}
        <ScrollView style={todoScreenStyles.filterScroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
          {([['all', t('open')], ['overdue', t('overdue')], ['due_soon', t('dueSoon')], ['completed', t('completed')]] as const).map(([key, label]) =>
            <TodoSecondaryButton key={key} label={label} active={view === key} onPress={() => setView(key)} />,
          )}
        </ScrollView>
        {showCreate ? <TodoCard>
          <Text style={todoScreenStyles.sectionTitle}>{t('addTask')}</Text>
          <Field label={t('title')} value={title} onChangeText={setTitle} autoCapitalize="sentences" placeholder={t('taskTitleExample')} />
          <Field label={t('dueDateOptional')} value={dueAt} onChangeText={setDueAt} placeholder={t('dateFormat')} keyboardType="numbers-and-punctuation" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <TodoPrimaryButton label={t('saveTask')} onPress={() => void createTodo()} disabled={!title.trim()} />
            <TodoSecondaryButton label={t('cancel')} onPress={() => { setShowCreate(false); setTitle(''); setDueAt(''); }} />
          </View>
        </TodoCard> : null}
      </View>}
      ListEmptyComponent={<StateMessage message={view === 'completed' ? t('emptyCompleted') : t('emptyTasks')} actionLabel={`＋ ${t('addTask')}`} onAction={() => setShowCreate(true)} />}
      renderItem={({ item }) => item.kind === 'task_plan'
        ? renderPlan(item)
        : <TodoCard key={item.key}>{renderTodoLine(item.todo)}</TodoCard>}
    />

    <Modal
      visible={reminderTodo !== undefined}
      transparent
      animationType="fade"
      onRequestClose={() => { if (busyId === undefined) setReminderTodo(undefined); }}
    >
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(15, 23, 42, 0.48)' }}>
        <TodoCard>
          <Text style={todoScreenStyles.sectionTitle}>{t('reminderSettings')}</Text>
          <Text style={styles.muted}>{reminderTodo?.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
          <Text style={{ color: todoColors.ink, fontWeight: '600' }}>{t('remindersEnabled')}</Text>
            <Switch
              accessibilityLabel={t('enableTaskReminders')}
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              disabled={busyId !== undefined}
            />
          </View>
          <Text style={{ color: todoColors.ink, fontWeight: '600' }}>{t('remindMe')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TODO_REMINDER_LEAD_DAY_OPTIONS.map((day) => <TodoSecondaryButton
              key={day}
              label={t('daysBeforeDue', { days: day })}
              active={reminderLeadDays.includes(day)}
              onPress={() => setReminderLeadDays((current) => toggleTodoReminderLeadDay(current, day))}
              disabled={busyId !== undefined}
            />)}
          </View>
          <Text style={styles.muted}>{t('reminderSchedule')}</Text>
          {reminderError ? <Text accessibilityRole="alert" style={styles.error}>{reminderError}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <TodoPrimaryButton label={busyId === reminderTodo?.todo_id ? t('saving') : t('saveReminders')} onPress={() => void saveReminderSettings()} disabled={busyId !== undefined} />
            <TodoSecondaryButton label={t('cancel')} onPress={() => setReminderTodo(undefined)} disabled={busyId !== undefined} />
          </View>
        </TodoCard>
      </View>
    </Modal>
  </>;
}

const todoScreenStyles = StyleSheet.create({
  screen: { backgroundColor: todoColors.canvas },
  content: { gap: 16, paddingTop: 20 },
  headerStack: { gap: 14 },
  header: { backgroundColor: todoColors.blue, backgroundImage: 'linear-gradient(120deg, #095CBF 0%, #1A73E8 62%, #43A5F7 100%)', boxShadow: '0 3px 7px rgba(25, 59, 115, 0.14)', marginHorizontal: -20, marginTop: -20, minHeight: 210, overflow: 'hidden', paddingBottom: 45, paddingHorizontal: 20, position: 'relative' },
  headerWaves: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  waveHighlight: { backgroundColor: '#83C5FF', borderRadius: 999, height: 102, opacity: 0.42, position: 'absolute', right: -72, top: 88, transform: [{ rotate: '-12deg' }], width: 265 },
  waveMid: { backgroundColor: '#B8DDFF', borderRadius: 999, bottom: -66, height: 118, left: '-14%', position: 'absolute', transform: [{ rotate: '-5deg' }], width: '124%' },
  waveFront: { backgroundColor: todoColors.canvas, borderRadius: 999, bottom: -88, height: 112, left: '-15%', position: 'absolute', transform: [{ rotate: '3deg' }], width: '132%' },
  filterScroll: { marginTop: -10 },
  headerRow: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  headerCopy: { flex: 1, gap: 4, minWidth: 0 },
  screenTitle: { color: todoColors.white, fontSize: 32, fontWeight: '700' },
  screenSubtitle: { color: todoColors.white, fontSize: 14, lineHeight: 20 },
  addButton: { alignItems: 'center', backgroundColor: todoColors.white, borderColor: todoColors.white, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 40, paddingHorizontal: 12 },
  addButtonActive: { backgroundColor: todoColors.blueDeep, borderColor: todoColors.white },
  addButtonText: { color: todoColors.blue, fontSize: 14, fontWeight: '700' },
  addButtonTextActive: { color: todoColors.white },
  pressedButton: { opacity: 0.78 },
  disabledButton: { opacity: 0.5 },
  error: { color: '#B42318', fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: todoColors.white, borderColor: todoColors.blueLine, borderRadius: 14, borderWidth: 1, elevation: 3, gap: 12, paddingHorizontal: 16, paddingVertical: 12, shadowColor: '#193B73', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.09, shadowRadius: 12 },
  sectionTitle: { color: todoColors.ink, flex: 1, fontSize: 18, fontWeight: '700' },
  primaryButton: { alignItems: 'center', backgroundColor: todoColors.blue, borderRadius: 12, justifyContent: 'center', minHeight: 46, paddingHorizontal: 16, paddingVertical: 11 },
  primaryButtonText: { color: todoColors.white, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  secondaryButton: { alignItems: 'center', backgroundColor: todoColors.white, borderColor: todoColors.blue, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 14, paddingVertical: 10 },
  secondaryButtonActive: { backgroundColor: todoColors.blue },
  secondaryButtonText: { color: todoColors.blue, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  secondaryButtonTextActive: { color: todoColors.white },
});

const todoRowStyles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 7 },
  goalRow: { backgroundColor: todoColors.white, borderColor: todoColors.blueLine, borderRadius: 12, borderWidth: 1, paddingHorizontal: 10 },
  subtaskRow: { backgroundColor: '#F3F8FE', borderColor: todoColors.blueLine, borderRadius: 12, borderWidth: 1, marginBottom: 6, paddingHorizontal: 10 },
  contextRow: { opacity: 0.68 },
  stateMark: { alignItems: 'center', borderRadius: 4, borderWidth: 1.8, height: 20, justifyContent: 'center', width: 20 },
  title: { color: todoColors.ink, flex: 1, flexShrink: 1, fontSize: 18, fontWeight: '700', lineHeight: 24, minWidth: 0 },
  completedTitle: { color: todoColors.muted, textDecorationLine: 'line-through' },
  taskMain: { gap: 6 },
  taskLabels: { alignItems: 'flex-start', gap: 2 },
  titleLine: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 44 },
  checkboxTarget: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  taskContent: { gap: 7, minWidth: 0 },
  roleLabel: { backgroundColor: '#E4F0FF', borderRadius: 8, color: todoColors.blueDeep, fontSize: 12, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4 },
  contextLabel: { color: todoColors.muted, fontSize: 12, fontWeight: '600' },
  meta: { color: todoColors.muted, fontSize: 12, lineHeight: 18 },
  metaDot: { color: todoColors.muted, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  dateChip: { backgroundColor: todoColors.highBg, borderRadius: 8, color: todoColors.high, fontSize: 13, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5 },
  importanceChip: { borderRadius: 999, fontSize: 11, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 4 },
  highChip: { backgroundColor: todoColors.highBg, color: todoColors.high },
  mediumChip: { backgroundColor: todoColors.mediumBg, color: todoColors.medium },
  lowChip: { backgroundColor: todoColors.lowBg, color: todoColors.low },
  unknownChip: { backgroundColor: '#EDF2F8', color: todoColors.muted },
  actions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'nowrap', gap: 8, justifyContent: 'center', paddingTop: 2, width: '100%' },
  iconButton: { alignItems: 'center', backgroundColor: '#F6F9FD', borderColor: todoColors.blueLine, borderRadius: 10, borderWidth: 1, flexBasis: 66, flexDirection: 'row', flexGrow: 0, flexShrink: 1, gap: 4, height: 40, justifyContent: 'center', minWidth: 56, paddingHorizontal: 4 },
  reminderIconButton: { backgroundColor: todoColors.white },
  activeReminderButton: { backgroundColor: todoColors.blueLight, borderColor: todoColors.blue },
  deleteIconButton: { backgroundColor: todoColors.highBg, borderColor: '#F6C9CE' },
  iconCaption: { color: todoColors.ink, fontSize: 10, fontWeight: '700' },
  deleteIconCaption: { color: todoColors.high },
  disabledIconCaption: { color: todoColors.muted },
  editForm: { gap: 8, paddingTop: 2 },
  planHeading: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  planEyebrow: { color: todoColors.muted, fontSize: 12, fontWeight: '600' },
  planTitle: { color: todoColors.ink, fontSize: 18, fontWeight: '700', lineHeight: 24 },
  planStatus: { alignItems: 'center', backgroundColor: '#E8F3FF', borderRadius: 9, flexDirection: 'row', gap: 6, marginRight: 'auto', paddingHorizontal: 10, paddingVertical: 6 },
  planStatusDone: { backgroundColor: '#E7F6EE' },
  planStatusDot: { backgroundColor: todoColors.blue, borderRadius: 99, height: 8, width: 8 },
  planStatusDotDone: { backgroundColor: todoColors.success },
  planStatusText: { color: todoColors.blueDeep, fontSize: 12, fontWeight: '700' },
  planStatusTextDone: { color: todoColors.success },
  disclosureButton: { alignItems: 'center', borderColor: todoColors.blueLine, borderRadius: 10, borderWidth: 1, height: 38, justifyContent: 'center', width: 38 },
  disclosureText: { color: todoColors.blue, fontSize: 18, fontWeight: '700' },
  progressBlock: { gap: 8, paddingTop: 1 },
  progressSummary: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  progressCount: { color: todoColors.muted, fontSize: 13, fontWeight: '600' as const },
  progressPercent: { color: todoColors.muted, fontSize: 13, fontWeight: '700' as const },
  progressTrack: { backgroundColor: '#DCE6F2', borderRadius: 99, height: 9, overflow: 'hidden' },
  progressFill: { backgroundColor: todoColors.blue, borderRadius: 4, height: '100%' },
  unavailableBlock: { gap: 6 },
  unavailableProgress: { color: todoColors.muted, fontSize: 12, fontStyle: 'italic', paddingTop: 2 },
  planBody: { gap: 4, paddingTop: 2 },
  children: { borderLeftColor: '#C7DBF5', borderLeftWidth: 1, gap: 3, marginLeft: 8, paddingLeft: 12, paddingTop: 2 },
  childrenHeading: { alignItems: 'center', flexDirection: 'row', gap: 8, paddingBottom: 4, paddingTop: 2 },
  childrenLabel: { color: todoColors.ink, fontSize: 14, fontWeight: '700', paddingVertical: 3 },
  childrenRule: { backgroundColor: todoColors.blueLine, flex: 1, height: 1 },
  noVisibleChildren: { color: todoColors.muted, fontSize: 12, paddingVertical: 8 },
});

const todoActionIconStyles = StyleSheet.create({
  canvas: { alignItems: 'center', height: 20, justifyContent: 'center', position: 'relative', width: 20 },
  bell: { borderBottomLeftRadius: 3, borderBottomRightRadius: 3, borderBottomWidth: 0, borderLeftWidth: 1.8, borderRightWidth: 1.8, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderTopWidth: 1.8, height: 12, position: 'absolute', top: 2, width: 14 },
  bellBase: { borderRadius: 2, bottom: 3, height: 2, position: 'absolute', width: 17 },
  bellClapper: { borderRadius: 3, bottom: 0, height: 4, position: 'absolute', width: 4 },
  pencil: { borderRadius: 2, height: 15, position: 'absolute', transform: [{ rotate: '42deg' }], width: 4 },
  pencilTip: { borderLeftColor: 'transparent', borderLeftWidth: 3, borderRightColor: 'transparent', borderRightWidth: 3, borderTopWidth: 5, bottom: 1, position: 'absolute', transform: [{ rotate: '42deg' }] },
  binRim: { borderRadius: 1, height: 2, position: 'absolute', top: 4, width: 15 },
  binHandle: { borderRadius: 1, height: 2, position: 'absolute', top: 1, width: 6 },
  bin: { alignItems: 'center', borderBottomLeftRadius: 3, borderBottomRightRadius: 3, borderBottomWidth: 1.7, borderLeftWidth: 1.7, borderRightWidth: 1.7, flexDirection: 'row', gap: 3, height: 11, justifyContent: 'center', position: 'absolute', top: 7, width: 12 },
  binLine: { borderRadius: 1, height: 6, width: 1.5 },
});
