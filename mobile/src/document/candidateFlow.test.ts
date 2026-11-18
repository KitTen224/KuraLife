import { getUnsavedCandidates, moveCandidateKey, toggleCandidateGroupKeys, validateCandidateDraft } from './candidateFlow';
import type { MockAiCandidate } from './types';

const candidate = (key: string): MockAiCandidate => ({ candidate_key: key, role: 'subtask', parent_candidate_key: null, sort_order: 1, title: key, action: 'mock action', important_note: null, category_code: 'administrative', importance_code: 'medium', due_at: null, due_at_locked: false, amount_minor: null, currency_code: null, billing_month: null, payment_detected: false, source_page_no: 1 });

describe('candidate confirmation boundary', () => {
  it('only returns explicitly selected and not-yet-saved candidates', () => {
    const candidates = [candidate('a'), candidate('b')];
    expect(getUnsavedCandidates(candidates, new Set(['a']), new Set())).toEqual([candidates[0]]);
    expect(getUnsavedCandidates(candidates, new Set(['a', 'b']), new Set(['a']))).toEqual([candidates[1]]);
  });

  it('selects and clears the whole task combo as one unit', () => {
    expect(toggleCandidateGroupKeys([], ['goal', 'subtask-1'])).toEqual(['goal', 'subtask-1']);
    expect(toggleCandidateGroupKeys(['goal', 'subtask-1'], ['goal', 'subtask-1'])).toEqual([]);
    expect(toggleCandidateGroupKeys(['goal'], ['goal', 'subtask-1'])).toEqual(['goal', 'subtask-1']);
  });

  it('moves subtasks without moving the goal', () => {
    expect(moveCandidateKey(['subtask-1', 'subtask-2', 'subtask-3'], 'subtask-2', 'up')).toEqual(['subtask-2', 'subtask-1', 'subtask-3']);
    expect(moveCandidateKey(['subtask-1', 'subtask-2', 'subtask-3'], 'subtask-2', 'down')).toEqual(['subtask-1', 'subtask-3', 'subtask-2']);
    expect(moveCandidateKey(['subtask-1'], 'subtask-1', 'up')).toEqual(['subtask-1']);
  });

  it('rejects missing task content and invalid dates before a save request', () => {
    expect(validateCandidateDraft({ action: ' ', importantNote: '', dueAt: '' })).toContain('content');
    expect(validateCandidateDraft({ action: 'Task', importantNote: '', dueAt: '2026/12/01' })).toContain('YYYY-MM-DD');
    expect(validateCandidateDraft({ action: 'Task', importantNote: '', dueAt: '2026-12-01' })).toBeNull();
  });

  it('keeps subtask dates inside the approved document window', () => {
    expect(validateCandidateDraft({ action: 'Task', importantNote: '', dueAt: '2026-11-11' }, { minDate: '2026-11-12', maxDate: '2026-12-15' })).toContain('before today');
    expect(validateCandidateDraft({ action: 'Task', importantNote: '', dueAt: '2026-12-16' }, { minDate: '2026-11-12', maxDate: '2026-12-15' })).toContain('document deadline');
    expect(validateCandidateDraft({ action: 'Task', importantNote: '', dueAt: '2026-12-10' }, { minDate: '2026-11-12', maxDate: '2026-12-15' })).toBeNull();
  });
});
