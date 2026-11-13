import type { MockAiCandidate } from './types';

export type CandidateDraft = {
  action: string;
  importantNote: string;
  dueAt: string;
};

export function getUnsavedCandidates(candidates: MockAiCandidate[], selectedKeys: Set<string>, savedKeys: Set<string>) {
  return candidates.filter((candidate) => selectedKeys.has(candidate.candidate_key) && !savedKeys.has(candidate.candidate_key));
}

export function getSelectedCandidates(candidates: MockAiCandidate[], selectedKeys: string[], savedKeys: string[] = []) {
  const selected = new Set(selectedKeys);
  const saved = new Set(savedKeys);
  return getUnsavedCandidates(candidates, selected, saved);
}

export function toggleCandidateGroupKeys(selectedKeys: string[], candidateKeys: string[]) {
  const allSelected = candidateKeys.every((key) => selectedKeys.includes(key));
  return allSelected ? selectedKeys.filter((key) => !candidateKeys.includes(key)) : Array.from(new Set([...selectedKeys, ...candidateKeys]));
}

export function moveCandidateKey(keys: string[], candidateKey: string, direction: 'up' | 'down') {
  const index = keys.indexOf(candidateKey);
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || targetIndex < 0 || targetIndex >= keys.length) return keys;
  const next = [...keys];
  const currentKey = next[index];
  const targetKey = next[targetIndex];
  if (currentKey === undefined || targetKey === undefined) return keys;
  next[index] = targetKey;
  next[targetIndex] = currentKey;
  return next;
}

export function validateCandidateDraft(draft: CandidateDraft, range: { minDate?: string; maxDate?: string } = {}): string | null {
  if (!draft.action.trim()) return 'Each selected candidate needs task content.';
  if (draft.dueAt !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(draft.dueAt)) return 'Due date must use YYYY-MM-DD or blank.';
  if (draft.dueAt !== '' && range.minDate && draft.dueAt < range.minDate) return 'A subtask date cannot be before today.';
  if (draft.dueAt !== '' && range.maxDate && draft.dueAt > range.maxDate) return 'A subtask date cannot be after the document deadline.';
  return null;
}
