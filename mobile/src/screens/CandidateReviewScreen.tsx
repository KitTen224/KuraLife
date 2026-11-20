import { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ApiError, api, userFacingError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import { getSelectedCandidates, validateCandidateDraft, type CandidateDraft } from '../document/candidateFlow';
import type { MockAiCandidate } from '../document/types';
import type { RootStackParamList } from '../navigation/types';
import { Card, Field, IconButton, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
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

function TaskPlanCard({ goal, subtasks, selected, saved, draftFor, deadline, onToggle, onChange, onRemove, onMove }: { goal: MockAiCandidate; subtasks: MockAiCandidate[]; selected: boolean; saved: boolean; draftFor: (candidate: MockAiCandidate) => CandidateDraft; deadline: string | null; onToggle: () => void; onChange: (candidateKey: string, draft: CandidateDraft) => void; onRemove: (candidateKey: string) => void; onMove: (candidateKey: string, direction: 'up' | 'down') => void }) {
  return <View style={[styles.card, { borderColor: selected ? colors.primary : colors.line, borderWidth: selected ? 2 : 1, gap: 12 }]}>
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
      <SelectionCircle selected={selected || saved} disabled={saved} onPress={onToggle} label="Select this complete task combo" />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '800' }}>Complete task combo</Text>
        <Text style={styles.muted}>{selected ? 'Selected: the goal and all subtasks will be saved together.' : 'Select the whole package to save it to ToDo.'}</Text>
      </View>
    </View>
    <View style={{ gap: 8 }}>
      <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 }}>MAIN GOAL</Text>
      <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '800' }}>{goal.title}</Text>
      <Text style={styles.muted}>Page {goal.source_page_no} - Importance {goal.importance_code}</Text>
      <CandidateDetails candidate={goal} selected={selected} draft={draftFor(goal)} deadline={deadline} onChange={() => undefined} />
    </View>
    {subtasks.length > 0 ? <View style={{ borderLeftColor: colors.line, borderLeftWidth: 2, gap: 14, marginLeft: 16, paddingLeft: 14 }}>
      <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 }}>SUBTASKS IN THIS COMBO</Text>
      {subtasks.map((candidate, index) => <View key={candidate.candidate_key} style={{ gap: 6 }}>
        <Text style={{ color: colors.ink, fontWeight: '700' }}>{index + 1}. {candidate.title}</Text>
        <Text style={styles.muted}>{candidate.source_page_no ? `Page ${candidate.source_page_no}` : 'Added by you'} - Importance {candidate.importance_code}</Text>
        <CandidateDetails candidate={candidate} selected={selected} draft={draftFor(candidate)} deadline={deadline} onChange={(draft) => onChange(candidate.candidate_key, draft)} />
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
          <IconButton icon="↑" accessibilityLabel={`Move subtask ${index + 1} up`} accessibilityHint="Moves this subtask earlier in the combo." onPress={() => onMove(candidate.candidate_key, 'up')} disabled={index === 0 || saved} />
          <IconButton icon="↓" accessibilityLabel={`Move subtask ${index + 1} down`} accessibilityHint="Moves this subtask later in the combo." onPress={() => onMove(candidate.candidate_key, 'down')} disabled={index === subtasks.length - 1 || saved} />
          <IconButton icon="×" accessibilityLabel={`Remove subtask ${index + 1}`} accessibilityHint="Asks for confirmation before removing this subtask from the combo." onPress={() => onRemove(candidate.candidate_key)} disabled={saved} />
        </View>
      </View>)}
    </View> : <Text style={styles.muted}>This combo has one main goal and no additional subtasks.</Text>}
  </View>;
}

function StandaloneCandidateCard({ candidate, selected, saved, onToggle }: { candidate: MockAiCandidate; selected: boolean; saved: boolean; onToggle: () => void }) {
  return <Card><View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}><SelectionCircle selected={selected || saved} disabled={saved} onPress={onToggle} label={`Select ${candidate.title}`} /><View style={{ flex: 1, gap: 5 }}><Text style={{ color: colors.ink, fontSize: 17, fontWeight: '800' }}>{candidate.title}</Text><Text style={styles.muted}>{candidate.action || 'No action description was returned.'}</Text><Text style={styles.muted}>{candidate.due_at ? `Due ${formatDate(candidate.due_at)}` : 'Due date: not confirmed'} · Page {candidate.source_page_no ?? 'not specified'}</Text><CandidatePaymentFacts candidate={candidate} />{candidate.important_note ? <Text style={styles.muted}>Important note: {candidate.important_note}</Text> : null}</View></View></Card>;
}

export function CandidateReviewScreen({ navigation }: Props) {
  const { token, user, signOut } = useAuth();
  const { result, analysisSessionId, candidateDrafts, selectedCandidateKeys, savedCandidateKeys, toggleCandidateGroup, addCandidate, removeCandidate, moveSubtask, updateCandidateDraft, markCandidatesSaved, reset } = useDocumentFlow();
  const [saving, setSaving] = useState(false);
  const [taskPlanNotificationsEnabled, setTaskPlanNotificationsEnabled] = useState(false);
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
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.title}>Proposed task combo</Text>
    <Text style={styles.subtitle}>The goal and its subtasks form one package. Select the package together; you can adjust the subtask details after selecting it.</Text>
    <Card><Text style={{ color: colors.ink, fontWeight: '700' }}>{result.task_plan.title}</Text><Text style={styles.muted}>Document importance: {result.task_plan.document_importance_code}</Text><Text style={styles.muted}>{result.task_plan.due_at ? `Document deadline: ${formatDate(result.task_plan.due_at)}` : 'Document deadline: not confirmed'}</Text></Card>
    {error ? <StateMessage message={error} /> : null}
    <View style={{ gap: 4 }}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel="Enable Task Plan reminders" accessibilityState={{ checked: taskPlanNotificationsEnabled, disabled: saving }} disabled={saving} onPress={() => setTaskPlanNotificationsEnabled((enabled) => !enabled)} style={{ alignItems: 'center', flexDirection: 'row', gap: 10, minHeight: 44 }}>
        <View style={{ alignItems: 'center', borderColor: taskPlanNotificationsEnabled ? colors.primary : colors.muted, borderRadius: 4, borderWidth: 2, height: 22, justifyContent: 'center', width: 22 }}>
          {taskPlanNotificationsEnabled ? <View style={{ backgroundColor: colors.primary, height: 12, width: 12 }} /> : null}
        </View>
        <Text style={{ color: colors.ink, flex: 1, fontWeight: '700' }}>Enable reminders for this Task Plan</Text>
      </Pressable>
      <Text style={styles.muted}>Reminders are sent 3 and 1 day before the due date at 09:00 JST. The Profile app setting remains the master switch.</Text>
    </View>
    <TaskPlanCard goal={goal} subtasks={subtasks} selected={planSelected} saved={taskPlanKeys.every((key) => savedCandidateKeys.includes(key))} draftFor={draftFor} deadline={result.task_plan.due_at} onToggle={() => toggleCandidateGroup(taskPlanKeys)} onChange={(candidateKey, draft) => updateCandidateDraft(candidateKey, draft)} onRemove={(candidateKey) => Alert.alert('Remove subtask?', 'This removes the subtask from this local combo. It is not saved yet.', [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => removeCandidate(candidateKey) }])} onMove={moveSubtask} />
    <SecondaryButton label={addFormOpen ? 'Close add-subtask form' : 'Add subtask'} onPress={() => { setAddFormOpen((open) => !open); setAddError(undefined); }} disabled={saving} />
    {addFormOpen ? <Card>
      <Text style={{ color: colors.ink, fontWeight: '800' }}>Add a useful subtask</Text>
      <Text style={styles.muted}>Add only a task that is genuinely useful for this document. Its source page stays empty because you added it.</Text>
      <Field label="Subtask title" value={newSubtaskTitle} onChangeText={setNewSubtaskTitle} autoCapitalize="sentences" placeholder="For example: Send the completed form" />
      <Field label="What needs to be done" value={newSubtaskAction} onChangeText={setNewSubtaskAction} autoCapitalize="sentences" placeholder="Describe the action through its expected result" />
      <Field label="Important note (optional)" value={newSubtaskNote} onChangeText={setNewSubtaskNote} autoCapitalize="sentences" />
      <Field label="Subtask date (optional)" value={newSubtaskDueAt} onChangeText={setNewSubtaskDueAt} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
      {addError ? <Text style={styles.error}>{addError}</Text> : null}
      <PrimaryButton label="Add subtask to this combo" onPress={addSubtask} />
    </Card> : null}
    <Text style={styles.muted}>{planSelected ? 'The complete combo is selected.' : 'Nothing will be saved until you select the complete combo.'}</Text>
    <PrimaryButton label={saving ? 'Saving task combo...' : 'Save task plan'} onPress={() => void save()} disabled={saving || !planSelected} />
    <SecondaryButton label="Back to explanation" onPress={() => navigation.goBack()} disabled={saving} />
    <SecondaryButton label="Cancel" onPress={cancel} disabled={saving} />
  </ScrollView>;
}
