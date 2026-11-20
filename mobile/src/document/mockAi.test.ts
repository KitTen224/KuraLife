import { MockAiError, runMockDocumentAnalysis } from './mockAi';

describe('Mock AI adapter', () => {
  it('returns a labeled structured result without external calls', async () => {
    const result = await runMockDocumentAnalysis({ pageCount: 2, explanationLanguage: 'vi' });
    expect(result.mock).toBe(true);
    expect(result.schema_version).toBe('kuralife-mock-ai-result-v1');
    expect(result.explanation_language).toBe('vi');
    expect(result.importance).toBe('medium');
    expect(result.page_count).toBe(2);
    expect(result.candidates.length).toBeGreaterThan(0);
    expect(result.candidates[0]?.source_page_no).toBe(1);
    expect(result.candidates[0]?.role).toBe('goal');
    expect(result.candidates[0]?.sort_order).toBe(0);
    expect(result.task_plan?.due_at).toBe('2026-11-21');
    expect(result.candidates[0]?.due_at).toBe('2026-11-21');
    expect(result.candidates[1]?.parent_candidate_key).toBe(result.task_plan!.goal_candidate_key);
    expect(result.candidates[1]?.title).toContain('記入');
    expect(result.candidates[1]?.due_at).toBe('2026-11-20');
    expect(result.next_steps.length).toBeGreaterThan(0);
  });

  it('supports an empty result without inventing candidates', async () => {
    const result = await runMockDocumentAnalysis({ pageCount: 1, explanationLanguage: 'ja_simple', mode: 'empty' });
    expect(result.candidates).toEqual([]);
    expect(result.full_translation_sample).toBeNull();
  });

  it('maps a single-action fixture to one candidate', async () => {
    const result = await runMockDocumentAnalysis({ pageCount: 1, explanationLanguage: 'vi', mode: 'single_action' });
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]?.role).toBe('goal');
  });

  it('supports a visible failure state', async () => {
    await expect(runMockDocumentAnalysis({ pageCount: 1, explanationLanguage: 'ja_simple', mode: 'failure' })).rejects.toBeInstanceOf(MockAiError);
  });
});
