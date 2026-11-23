import { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ApiError, api, userFacingError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import { getSelectedCandidates, validateCandidateDraft, type CandidateDraft } from '../document/candidateFlow';
import type { MockAiCandidate } from '../document/types';
import type { RootStackParamList } from '../navigation/types';
import { Card, Field, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
import { formatDate } from '../utils/format';
import { colors, styles } from '../theme';
import { syncAfterFirstTodoSave } from '../notifications/device';
import { getTaskPlanNotificationPreference } from '../notifications/taskPlanPreference';

type Props = NativeStackScreenProps<RootStackParamList, 'CandidateReview' | 'ProposedTaskCombo'>;

function SelectionCircle({ selected, disabled, onPress, label }: { selected: boolean; disabled: boolean; onPress: () => void; label: string }) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={onPress} style={{ alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44 }}>
    <View style={{ alignItems: 'center', borderColor: selected ? colors.primary : colors.muted, borderRadius: 14, borderWidth: 2, height: 24, justifyContent: 'center', width: 24 }}>
      {selected ? <View style={{ backgroundColor: colors.primary, borderRadius: 9, height: 16, width: 16 }} /> : null}
    </View>
  </Pressable>;
}

function CandidatePaymentFacts({ candidate }: { candidate: MockAiCandidate }) {
  if (!candidate.payment_detected) return <Text style={styles.muted}>No payment record will be created from this candidate.</Text>;
  const amount = candidate.amount_minor === null ? 'Amount: not confirmed' : `Amount: ${candidate.amount_minor} ${candidate.currency_code || ''}`.trim();
  return <Text style={styles.muted}>Payment detected · {amount} · Billing month: {candidate.billing_month || 'not confirmed'} · saved as unpaid</Text>;
}

function CandidateDetails({ candidate, selected, draft, deadline, onChange }: { candidate: MockAiCandidate; selected: boolean; draft: CandidateDraft; deadline: string | null; onChange: (draft: CandidateDraft) => void }) {
  const editable = selected && candidate.role === 'subtask';
  const validation = editable ? validateCandidateDraft(draft, { minDate: new Date().toISOString().slice(0, 10), maxDate: deadline || undefined }) : null;

  return <View style={{ gap: 8 }}>
    <Text style={{ color: colors.ink }}>{candidate.action}</Text>
    <CandidatePaymentFacts candidate={candidate} />
    {candidate.important_note ? <Text style={styles.muted}>Important note: {candidate.important_note}</Text> : null}
    {candidate.role === 'goal' ? <>
      <Text style={styles.muted}>This is the fixed main goal of the combo.</Text>
      <Text style={styles.muted}>{candidate.due_at ? `Document deadline: ${formatDate(candidate.due_at)}` : 'Document deadline: not confirmed'}</Text>
    </> : editable ? <View style={{ gap: 10 }}>
      <Text style={styles.muted}>You can adjust this subtask after selecting the combo. Its title and the document deadline stay fixed.</Text>
      <Field label="Task content" value={draft.action} onChangeText={(action) => onChange({ ...draft, action })} autoCapitalize="sentences" />
      <Field label="Important note" value={draft.importantNote} onChangeText={(importantNote) => onChange({ ...draft, importantNote })} autoCapitalize="sentences" />
      <Field label="Subtask date (optional)" value={draft.dueAt} onChangeText={(dueAt) => onChange({ ...draft, dueAt })} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
      {validation ? <Text style={styles.error}>{validation}</Text> : null}
    </View> : <Text style={styles.muted}>{candidate.due_at ? `Suggested subtask date: ${formatDate(candidate.due_at)}` : 'Subtask date: not confirmed'}</Text>}
  </View>;
}

function ComboActionButton({ label, icon, onPress, disabled = false }: { label: string; icon: 'up' | 'down' | 'remove'; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} disabled={disabled} style={({ pressed }) => [comboStyles.subtaskAction, disabled && comboStyles.subtaskActionDisabled, pressed && !disabled && comboStyles.pressed]}>
    {icon === 'remove' ? <View style={comboStyles.trashIcon}><View style={comboStyles.trashLid} /><View style={comboStyles.trashBody}><View style={comboStyles.trashLine} /><View style={comboStyles.trashLine} /></View></View> : <Text style={comboStyles.subtaskActionText}>{icon === 'up' ? '↑' : '↓'}</Text>}
  </Pressable>;
}

function ComboButton({ label, onPress, disabled = false, secondary = false }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} disabled={disabled} style={({ pressed }) => [comboStyles.button, secondary ? comboStyles.secondaryButton : comboStyles.primaryButton, disabled && comboStyles.buttonDisabled, pressed && !disabled && comboStyles.pressed]}>
    <Text style={[comboStyles.buttonText, secondary && comboStyles.secondaryButtonText]}>{label}</Text>
  </Pressable>;
}

function TaskPlanCard({ goal, subtasks, selected, saved, draftFor, deadline, onToggle, onChange, onRemove, onMove }: { goal: MockAiCandidate; subtasks: MockAiCandidate[]; selected: boolean; saved: boolean; draftFor: (candidate: MockAiCandidate) => CandidateDraft; deadline: string | null; onToggle: () => void; onChange: (candidateKey: string, draft: CandidateDraft) => void; onRemove: (candidateKey: string) => void; onMove: (candidateKey: string, direction: 'up' | 'down') => void }) {
  return <View style={[comboStyles.package, selected && comboStyles.packageSelected]}>
    <Pressable accessibilityRole="checkbox" accessibilityLabel="Select this complete task combo" accessibilityState={{ checked: selected || saved, disabled: saved }} disabled={saved} onPress={onToggle} style={comboStyles.packageSelect}>
      <View style={[comboStyles.checkbox, (selected || saved) && comboStyles.checkboxSelected]}>{selected || saved ? <Text style={comboStyles.checkboxTick}>✓</Text> : null}</View>
      <View style={comboStyles.packageCopy}>
        <Text style={comboStyles.packageTitle}>Complete task combo</Text>
        <Text style={comboStyles.muted}>{selected ? 'The goal and all subtasks will be saved together.' : 'Select the full package to save it to ToDo.'}</Text>
      </View>
    </Pressable>

    <View style={comboStyles.goalSection}>
      <Text style={comboStyles.sectionLabel}>Main goal</Text>
      <Text style={comboStyles.goalTitle}>{goal.title}</Text>
      <Text style={comboStyles.muted}>Page {goal.source_page_no} | Importance {goal.importance_code}</Text>
      <CandidateDetails candidate={goal} selected={selected} draft={draftFor(goal)} deadline={deadline} onChange={() => undefined} />
    </View>

    <View style={comboStyles.subtasksSection}>
      <Text style={comboStyles.sectionLabel}>Subtasks</Text>
      {subtasks.length > 0 ? <View style={comboStyles.subtaskTree}>{subtasks.map((candidate, index) => <View key={candidate.candidate_key} style={comboStyles.subtask}>
        <View style={comboStyles.subtaskHeading}>
          <Text style={comboStyles.subtaskIndex}>{index + 1}</Text>
          <View style={comboStyles.subtaskCopy}>
            <Text style={comboStyles.subtaskTitle}>{candidate.title}</Text>
            <Text style={comboStyles.muted}>{candidate.source_page_no ? `Page ${candidate.source_page_no}` : 'Added by you'} | Importance {candidate.importance_code}</Text>
          </View>
          <View style={comboStyles.subtaskActions}>
            <ComboActionButton label={`Move subtask ${index + 1} up`} icon="up" onPress={() => onMove(candidate.candidate_key, 'up')} disabled={index === 0 || saved} />
            <ComboActionButton label={`Move subtask ${index + 1} down`} icon="down" onPress={() => onMove(candidate.candidate_key, 'down')} disabled={index === subtasks.length - 1 || saved} />
            <ComboActionButton label={`Remove subtask ${index + 1}`} icon="remove" onPress={() => onRemove(candidate.candidate_key)} disabled={saved} />
          </View>
        </View>
        <CandidateDetails candidate={candidate} selected={selected} draft={draftFor(candidate)} deadline={deadline} onChange={(draft) => onChange(candidate.candidate_key, draft)} />
      </View>)}</View> : <Text style={comboStyles.muted}>This combo has one main goal and no additional subtasks.</Text>}
    </View>
  </View>;
}

function StandaloneCandidateCard({ candidate, selected, saved, onToggle }: { candidate: MockAiCandidate; selected: boolean; saved: boolean; onToggle: () => void }) {
  return <Card><View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}><SelectionCircle selected={selected || saved} disabled={saved} onPress={onToggle} label={`Select ${candidate.title}`} /><View style={{ flex: 1, gap: 5 }}><Text style={{ color: colors.ink, fontSize: 17, fontWeight: '800' }}>{candidate.title}</Text><Text style={styles.muted}>{candidate.action || 'No action description was returned.'}</Text><Text style={styles.muted}>{candidate.due_at ? `Due ${formatDate(candidate.due_at)}` : 'Due date: not confirmed'} · Page {candidate.source_page_no ?? 'not specified'}</Text><CandidatePaymentFacts candidate={candidate} />{candidate.important_note ? <Text style={styles.muted}>Important note: {candidate.important_note}</Text> : null}</View></View></Card>;
}

export function CandidateReviewScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { token, user, signOut } = useAuth();
  const { result, analysisSessionId, candidateDrafts, selectedCandidateKeys, savedCandidateKeys, toggleCandidateGroup, addCandidate, removeCandidate, moveSubtask, updateCandidateDraft, markCandidatesSaved, reset } = useDocumentFlow();
  const [saving, setSaving] = useState(false);
  const [taskPlanNotificationsEnabled, setTaskPlanNotificationsEnabled] = useState(false);
  const [reminderExplanationOpen, setReminderExplanationOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newSubtaskAction, setNewSubtaskAction] = useState('');
  const [newSubtaskNote, setNewSubtaskNote] = useState('');
  const [newSubtaskDueAt, setNewSubtaskDueAt] = useState('');
  const [addError, setAddError] = useState<string>();
  const idempotencyKey = useRef(`stage5-plan-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const candidates = result?.candidates || [];
  const goal = candidates.find((candidate) => candidate.role === 'goal');
  const subtasks = candidates.filter((candidate) => candidate.role === 'subtask');
  const taskPlanKeys = candidates.filter((candidate) => candidate.role !== 'standalone').map((candidate) => candidate.candidate_key);
  const planSelected = taskPlanKeys.length > 0 && taskPlanKeys.every((key) => selectedCandidateKeys.includes(key) || savedCandidateKeys.includes(key));
  const selected = useMemo(() => getSelectedCandidates(subtasks, selectedCandidateKeys, savedCandidateKeys), [savedCandidateKeys, selectedCandidateKeys, subtasks]);
  const hasDraftChanges = selectedCandidateKeys.length > 0 || Object.keys(candidateDrafts).length > 0 || candidates.some((candidate) => candidate.candidate_key.startsWith('manual-subtask-'));
  const draftFor = (candidate: MockAiCandidate): CandidateDraft => candidateDrafts[candidate.candidate_key] || { action: candidate.action, importantNote: candidate.important_note || '', dueAt: candidate.due_at || '' };
  const leaveHome = () => { reset(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] }); };
  const purgeTransientAnalysis = async () => {
    if (!token || analysisSessionId === null) return;
    try { await api.analysis.cancel(token, analysisSessionId); } catch { /* TTL fallback keeps cleanup retryable. */ }
  };
  const leaveHomeAfterCleanup = async () => { await purgeTransientAnalysis(); leaveHome(); };
  const cancel = () => {
    if (!hasDraftChanges) { void leaveHomeAfterCleanup(); return; }
    Alert.alert('Discard task combo?', 'Your selection and subtask edits will be removed from this local draft.', [{ text: 'Keep reviewing', style: 'cancel' }, { text: 'Discard', style: 'destructive', onPress: () => { void leaveHomeAfterCleanup(); } }]);
  };

  const addSubtask = () => {
    const title = newSubtaskTitle.trim();
    const action = newSubtaskAction.trim();
    if (!title) { setAddError('Enter a short title for the new subtask.'); return; }
    const draft = { action, importantNote: newSubtaskNote.trim(), dueAt: newSubtaskDueAt.trim() };
    const validation = validateCandidateDraft(draft, { minDate: new Date().toISOString().slice(0, 10), maxDate: result?.task_plan?.due_at || undefined });
    if (validation) { setAddError(validation); return; }
    if (!goal || !result?.task_plan) return;
    const candidateKey = `manual-subtask-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const candidate: MockAiCandidate = {
      candidate_key: candidateKey,
      role: 'subtask',
      parent_candidate_key: goal.candidate_key,
      sort_order: subtasks.length + 1,
      title,
      action,
      important_note: draft.importantNote || null,
      category_code: goal.category_code,
      importance_code: 'unknown',
      due_at: draft.dueAt || null,
      due_at_locked: false,
      amount_minor: null,
      currency_code: null,
      billing_month: null,
      payment_detected: false,
      source_page_no: null,
    };
    const wasSelected = planSelected;
    addCandidate(candidate);
    updateCandidateDraft(candidateKey, draft);
    if (wasSelected) toggleCandidateGroup([...taskPlanKeys, candidateKey]);
    setNewSubtaskTitle('');
    setNewSubtaskAction('');
    setNewSubtaskNote('');
    setNewSubtaskDueAt('');
    setAddError(undefined);
    setAddFormOpen(false);
  };

  const save = async () => {
    if (!token || !result) return;
    if (!result.task_plan) {
      const standalone = candidates.filter((candidate) => candidate.role === 'standalone' && selectedCandidateKeys.includes(candidate.candidate_key) && !savedCandidateKeys.includes(candidate.candidate_key));
      if (standalone.length === 0) { setError('Select at least one action candidate before saving.'); return; }
      setSaving(true);
      setError(undefined);
      let savedAny = false;
      let notificationSyncStarted = false;
      const syncIfSaved = () => {
        if (savedAny && !notificationSyncStarted && user?.user_id) {
          notificationSyncStarted = true;
          void syncAfterFirstTodoSave(token, user.user_id);
        }
      };
      try {
        for (const candidate of standalone) {
          await api.todos.create(token, { title: candidate.title, action: candidate.action, important_note: candidate.important_note, category_code: candidate.category_code, importance_code: candidate.importance_code, due_at: candidate.due_at, source_page_no: candidate.source_page_no, amount_minor: candidate.amount_minor, currency_code: candidate.currency_code, billing_month: candidate.billing_month, payment_detected: candidate.payment_detected }, `stage6-${candidate.candidate_key}`);
          savedAny = true;
        }
        syncIfSaved();
        await purgeTransientAnalysis();
        markCandidatesSaved(standalone.map((candidate) => candidate.candidate_key));
        leaveHome();
      } catch (reason) {
        if (reason instanceof ApiError && reason.status === 401) await signOut();
        else {
          syncIfSaved();
          setError(userFacingError(reason));
        }
      } finally { setSaving(false); }
      return;
    }
    if (!goal) return;
    if (!planSelected) { setError('Select the complete task combo before saving.'); return; }
    const invalid = selected.find((candidate) => validateCandidateDraft(draftFor(candidate), { minDate: new Date().toISOString().slice(0, 10), maxDate: result.task_plan?.due_at || undefined }) !== null);
    if (invalid) { setError('Please fix the selected subtask content or date before saving.'); return; }
    setSaving(true);
    setError(undefined);
    try {
      const notification = getTaskPlanNotificationPreference(taskPlanNotificationsEnabled);
      await api.taskPlans.create(token, {
        title: result.task_plan.title,
        document_type_code: result.task_plan.document_type_code,
        document_importance_code: result.task_plan.document_importance_code,
        due_at: result.task_plan.due_at,
        ...(notification ? { notification } : {}),
        goal: {
          title: goal.title,
          action: goal.action,
          important_note: goal.important_note,
          category_code: goal.category_code,
          importance_code: goal.importance_code,
          due_at: goal.due_at,
          source_page_no: goal.source_page_no,
          amount_minor: goal.amount_minor,
          currency_code: goal.currency_code,
          billing_month: goal.billing_month,
          payment_detected: goal.payment_detected,
        },
        subtasks: selected.map((candidate) => {
          const draft = draftFor(candidate);
          return {
            candidate_key: candidate.candidate_key,
            title: candidate.title,
            action: draft.action.trim(),
            important_note: draft.importantNote.trim() || null,
            category_code: candidate.category_code,
            importance_code: candidate.importance_code,
            due_at: draft.dueAt || null,
            source_page_no: candidate.source_page_no,
            amount_minor: candidate.amount_minor,
            currency_code: candidate.currency_code,
            billing_month: candidate.billing_month,
            payment_detected: candidate.payment_detected,
          };
        }),
      }, idempotencyKey.current);
      if (user?.user_id) void syncAfterFirstTodoSave(token, user.user_id);
      await purgeTransientAnalysis();
      markCandidatesSaved(taskPlanKeys);
      leaveHome();
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) await signOut();
      else setError(userFacingError(reason));
    } finally {
      setSaving(false);
    }
  };

  if (!result) return <ScrollView style={styles.screen} contentContainerStyle={styles.content}><StateMessage message="No analysis result is available." actionLabel="Start again" onAction={() => navigation.navigate('DocumentPreparation')} /></ScrollView>;
  if (!result.task_plan) return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.title}>Review action candidates</Text>
    <Text style={styles.subtitle}>Select the standalone actions you confirmed. Each selected action is saved as its own ToDo.</Text>
    {error ? <StateMessage message={error} /> : null}
    {candidates.filter((candidate) => candidate.role === 'standalone').map((candidate) => <StandaloneCandidateCard key={candidate.candidate_key} candidate={candidate} selected={selectedCandidateKeys.includes(candidate.candidate_key)} saved={savedCandidateKeys.includes(candidate.candidate_key)} onToggle={() => toggleCandidateGroup([candidate.candidate_key])} />)}
    <PrimaryButton label={saving ? 'Saving candidates…' : 'Save selected ToDos'} onPress={() => void save()} disabled={saving || !candidates.some((candidate) => candidate.role === 'standalone' && selectedCandidateKeys.includes(candidate.candidate_key))} />
    <SecondaryButton label="Back to explanation" onPress={() => navigation.goBack()} disabled={saving} />
    <SecondaryButton label="Cancel" onPress={cancel} disabled={saving} />
  </ScrollView>;
  if (!goal) return <ScrollView style={styles.screen} contentContainerStyle={styles.content}><StateMessage message="The task plan result is missing its main goal." actionLabel="Start again" onAction={() => navigation.navigate('DocumentPreparation')} /></ScrollView>;
  return <SafeAreaView edges={[]} style={comboStyles.screen}>
    <StatusBar style="light" />
    <ScrollView style={comboStyles.canvas} contentContainerStyle={[comboStyles.content, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
      <View style={[comboStyles.header, { paddingTop: insets.top + 10 }]}>
        <Text accessibilityRole="header" style={comboStyles.headerTitle}>Proposed task combo</Text>
        <Text style={comboStyles.headerSubtitle}>The goal and its subtasks form one package. Select the package together; you can adjust the subtask details after selecting it.</Text>
        <View pointerEvents="none" style={comboStyles.headerWave} />
      </View>

      <View style={comboStyles.summaryCard}>
        <Text style={comboStyles.summaryLabel}>Task plan</Text>
        <Text style={comboStyles.summaryTitle}>{result.task_plan.title}</Text>
        <View style={comboStyles.summaryFacts}>
          <View style={comboStyles.summaryFact}><Text style={comboStyles.factLabel}>Importance</Text><Text style={comboStyles.factValue}>{result.task_plan.document_importance_code}</Text></View>
          <View style={comboStyles.summaryFact}><Text style={comboStyles.factLabel}>Deadline</Text><Text style={comboStyles.factValue}>{result.task_plan.due_at ? formatDate(result.task_plan.due_at) : 'Not confirmed'}</Text></View>
        </View>
      </View>

      {error ? <StateMessage message={error} /> : null}

      <TaskPlanCard goal={goal} subtasks={subtasks} selected={planSelected} saved={taskPlanKeys.every((key) => savedCandidateKeys.includes(key))} draftFor={draftFor} deadline={result.task_plan.due_at} onToggle={() => toggleCandidateGroup(taskPlanKeys)} onChange={(candidateKey, draft) => updateCandidateDraft(candidateKey, draft)} onRemove={(candidateKey) => Alert.alert('Remove subtask?', 'This removes the subtask from this local combo. It is not saved yet.', [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => removeCandidate(candidateKey) }])} onMove={moveSubtask} />

      <ComboButton label={addFormOpen ? 'Close add-subtask form' : 'Add subtask'} onPress={() => { setAddFormOpen((open) => !open); setAddError(undefined); }} disabled={saving} secondary />
      {addFormOpen ? <View style={comboStyles.formCard}>
        <Text style={comboStyles.formTitle}>Add a useful subtask</Text>
        <Text style={comboStyles.muted}>Add only a task that is genuinely useful for this document. Its source page stays empty because you added it.</Text>
        <Field label="Subtask title" value={newSubtaskTitle} onChangeText={setNewSubtaskTitle} autoCapitalize="sentences" placeholder="For example: Send the completed form" />
        <Field label="What needs to be done" value={newSubtaskAction} onChangeText={setNewSubtaskAction} autoCapitalize="sentences" placeholder="Describe the action through its expected result" />
        <Field label="Important note (optional)" value={newSubtaskNote} onChangeText={setNewSubtaskNote} autoCapitalize="sentences" />
        <Field label="Subtask date (optional)" value={newSubtaskDueAt} onChangeText={setNewSubtaskDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
        {addError ? <Text style={comboStyles.error}>{addError}</Text> : null}
        <ComboButton label="Add subtask to this combo" onPress={addSubtask} />
      </View> : null}

      <Text style={[comboStyles.selectionStatus, planSelected ? comboStyles.selectionStatusSelected : comboStyles.selectionStatusUnselected]}>{planSelected ? 'The complete combo is selected.' : 'Nothing will be saved until you select the complete combo.'}</Text>
      <View style={comboStyles.reminderCard}>
        <View style={comboStyles.reminderRow}>
          <Pressable accessibilityRole="checkbox" accessibilityLabel="Enable Task Plan reminders" accessibilityState={{ checked: taskPlanNotificationsEnabled, disabled: saving }} disabled={saving} onPress={() => setTaskPlanNotificationsEnabled((enabled) => !enabled)} style={comboStyles.reminderToggle}>
            <View style={[comboStyles.checkbox, taskPlanNotificationsEnabled && comboStyles.checkboxSelected]}>{taskPlanNotificationsEnabled ? <Text style={comboStyles.checkboxTick}>✓</Text> : null}</View>
            <Text style={comboStyles.reminderTitle}>Enable reminders</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Reminder details" accessibilityState={{ expanded: reminderExplanationOpen }} onPress={() => setReminderExplanationOpen((open) => !open)} hitSlop={8} style={({ pressed }) => [comboStyles.helpButton, pressed && comboStyles.pressed]}>
            <Text style={comboStyles.helpText}>?</Text>
          </Pressable>
        </View>
        {reminderExplanationOpen ? <Text style={comboStyles.muted}>Reminders are sent 3 and 1 day before the due date at 09:00 JST. The Profile app setting remains the master switch.</Text> : null}
      </View>
      <ComboButton label={saving ? 'Saving task combo...' : 'Save task plan'} onPress={() => void save()} disabled={saving || !planSelected} />
      <ComboButton label="Back to explanation" onPress={() => navigation.goBack()} disabled={saving} secondary />
      <ComboButton label="Cancel" onPress={cancel} disabled={saving} secondary />
    </ScrollView>
  </SafeAreaView>;
}

const comboStyles = StyleSheet.create({
  screen: { backgroundColor: '#1A73E8', flex: 1 },
  canvas: { backgroundColor: '#F4F8FE', flex: 1 },
  content: { gap: 12, paddingHorizontal: 16, paddingTop: 0 },
  header: { backgroundColor: '#1A73E8', backgroundImage: 'linear-gradient(120deg, #095CBF 0%, #1A73E8 62%, #43A5F7 100%)', marginHorizontal: -16, overflow: 'hidden', paddingBottom: 30, paddingHorizontal: 16 },
  headerTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '700' },
  headerSubtitle: { color: '#FFFFFF', fontSize: 15, lineHeight: 21, marginTop: 6, maxWidth: 360 },
  headerWave: { backgroundColor: '#F4F8FE', borderTopLeftRadius: '65%', borderTopRightRadius: '70%', bottom: -22, height: 34, left: '-10%', position: 'absolute', transform: [{ rotate: '-2deg' }], width: '120%' },
  summaryCard: { backgroundColor: '#FFFFFF', borderColor: '#DCE8F6', borderRadius: 14, borderWidth: 1, elevation: 2, gap: 8, padding: 14, shadowColor: '#34506F', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4 },
  summaryLabel: { color: '#176BCE', fontSize: 12, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  summaryTitle: { color: '#142033', fontSize: 19, fontWeight: '700', lineHeight: 25 },
  summaryFacts: { flexDirection: 'row', gap: 10, marginTop: 2 },
  summaryFact: { backgroundColor: '#F4F8FE', borderRadius: 9, flex: 1, gap: 3, padding: 9 },
  factLabel: { color: '#4E5F78', fontSize: 12, fontWeight: '600' },
  factValue: { color: '#142033', fontSize: 14, fontWeight: '700' },
  reminderCard: { backgroundColor: '#FFFFFF', borderColor: '#DCE8F6', borderRadius: 14, borderWidth: 1, gap: 6, padding: 12 },
  reminderRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  reminderToggle: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 10, minHeight: 42 },
  reminderTitle: { color: '#142033', flex: 1, fontSize: 15, fontWeight: '700', lineHeight: 21 },
  helpButton: { alignItems: 'center', backgroundColor: '#EAF3FF', borderColor: '#B7D8FA', borderRadius: 11, borderWidth: 1, height: 23, justifyContent: 'center', width: 23 },
  helpText: { color: '#176BCE', fontSize: 15, fontWeight: '800', lineHeight: 19 },
  muted: { color: '#4E5F78', fontSize: 13, lineHeight: 19 },
  package: { backgroundColor: '#FFFFFF', borderColor: '#DCE8F6', borderRadius: 16, borderWidth: 1, elevation: 2, gap: 0, padding: 14, shadowColor: '#34506F', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5 },
  packageSelected: { borderColor: '#1A73E8', borderWidth: 2 },
  packageSelect: { alignItems: 'flex-start', flexDirection: 'row', gap: 10, minHeight: 50, paddingBottom: 12 },
  checkbox: { alignItems: 'center', borderColor: '#8A9AAF', borderRadius: 6, borderWidth: 2, height: 23, justifyContent: 'center', marginTop: 1, width: 23 },
  checkboxSelected: { backgroundColor: '#1A73E8', borderColor: '#1A73E8' },
  checkboxTick: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', lineHeight: 18 },
  packageCopy: { flex: 1, gap: 3 },
  packageTitle: { color: '#142033', fontSize: 17, fontWeight: '700' },
  goalSection: { borderTopColor: '#E5EDF7', borderTopWidth: 1, gap: 7, paddingVertical: 13 },
  sectionLabel: { color: '#176BCE', fontSize: 13, fontWeight: '700', letterSpacing: 0.35, textTransform: 'uppercase' },
  goalTitle: { color: '#142033', fontSize: 18, fontWeight: '700', lineHeight: 24 },
  subtasksSection: { borderTopColor: '#E5EDF7', borderTopWidth: 1, gap: 2, paddingTop: 13 },
  subtaskTree: { borderLeftColor: '#B7D8FA', borderLeftWidth: 2, gap: 2, marginLeft: 8, paddingLeft: 12 },
  subtask: { gap: 8, paddingVertical: 10 },
  subtaskHeading: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  subtaskIndex: { alignItems: 'center', backgroundColor: '#EAF3FF', borderRadius: 12, color: '#176BCE', fontSize: 13, fontWeight: '700', height: 24, lineHeight: 24, textAlign: 'center', width: 24 },
  subtaskCopy: { flex: 1, gap: 2, minWidth: 0 },
  subtaskTitle: { color: '#142033', fontSize: 16, fontWeight: '700', lineHeight: 21 },
  subtaskActions: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  subtaskAction: { alignItems: 'center', backgroundColor: '#F4F8FE', borderColor: '#D5E4F5', borderRadius: 8, borderWidth: 1, height: 34, justifyContent: 'center', width: 34 },
  subtaskActionDisabled: { opacity: 0.42 },
  subtaskActionText: { color: '#176BCE', fontSize: 20, fontWeight: '700', lineHeight: 23 },
  trashIcon: { alignItems: 'center', height: 17, justifyContent: 'flex-end', width: 15 },
  trashLid: { backgroundColor: '#B42318', borderRadius: 1, height: 2, marginBottom: 2, width: 15 },
  trashBody: { alignItems: 'center', borderBottomLeftRadius: 2, borderBottomRightRadius: 2, borderColor: '#B42318', borderWidth: 1.5, flexDirection: 'row', gap: 3, height: 12, justifyContent: 'center', width: 11 },
  trashLine: { backgroundColor: '#B42318', height: 6, width: 1 },
  pressed: { opacity: 0.78 },
  button: { alignItems: 'center', borderRadius: 12, justifyContent: 'center', minHeight: 48, paddingHorizontal: 16, width: '100%' },
  primaryButton: { backgroundColor: '#1A73E8' },
  secondaryButton: { backgroundColor: '#FFFFFF', borderColor: '#1A73E8', borderWidth: 1.5 },
  buttonDisabled: { backgroundColor: '#94B7CE', borderColor: '#94B7CE' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  secondaryButtonText: { color: '#1A73E8' },
  formCard: { backgroundColor: '#FFFFFF', borderColor: '#DCE8F6', borderRadius: 14, borderWidth: 1, gap: 10, padding: 14 },
  formTitle: { color: '#142033', fontSize: 17, fontWeight: '700' },
  error: { color: '#A3232B', fontSize: 14, lineHeight: 20 },
  selectionStatus: { borderRadius: 10, fontSize: 14, fontWeight: '600', lineHeight: 20, padding: 11 },
  selectionStatusSelected: { backgroundColor: '#EAF4FF', color: '#176BCE' },
  selectionStatusUnselected: { backgroundColor: '#F3F6FA', color: '#4E5F78' },
});
