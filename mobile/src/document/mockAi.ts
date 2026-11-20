import type { ExplanationLanguage, MockAiMode, MockAiResult } from './types';

export class MockAiError extends Error {
  constructor(message = 'Mock AI processing failed.') {
    super(message);
    this.name = 'MockAiError';
  }
}

const languageLabels: Record<ExplanationLanguage, string> = {
  ja_simple: '日本語',
  vi: 'Tiếng Việt',
  my: 'မြန်မာဘာသာ',
  ne: 'नेपाली',
  id: 'Bahasa Indonesia',
  km: 'ភាសាខ្មែរ',
};

const wait = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

export async function runMockDocumentAnalysis(input: {
  pageCount: number;
  explanationLanguage: ExplanationLanguage;
  documentTypeCode?: import('./types').DocumentTypeCode;
  mode?: MockAiMode;
  delayMs?: number;
}): Promise<MockAiResult> {
  await wait(Math.max(0, input.delayMs ?? 60));
  const mode = input.mode || 'success';
  if (mode === 'failure') throw new MockAiError();

  const empty = mode === 'empty';
  const singleAction = mode === 'single_action';
  const languageLabel = languageLabels[input.explanationLanguage];
  const documentTypeCode = input.documentTypeCode || 'official_notice';
  const goalCandidateKey = 'mock-goal-1';
  return {
    mock: true,
    schema_version: 'kuralife-mock-ai-result-v1',
    status: 'succeeded',
    document_type: empty ? '分類不明' : '行政手続きの案内（Mock）',
    task_plan: {
      title: empty ? '対応する内容を確認する（Mock）' : '申請書を提出する（Mock）',
      document_type_code: documentTypeCode,
      document_importance_code: empty ? 'unknown' : 'medium',
      due_at: empty ? null : '2026-11-21',
      goal_candidate_key: goalCandidateKey,
    },
    importance: empty ? 'unknown' : 'medium',
    document_language: 'ja',
    explanation_language: input.explanationLanguage,
    explanation: empty
      ? `${languageLabel}の説明候補はありません。文書を確認して、必要なら撮り直してください。`
      : `${languageLabel}のMock説明です。この書類には、期限を確認して必要な手続きを進める案内が含まれている想定です。実際の文書解析や正確性は確認していません。`,
    original_text_sample: empty ? null : 'Mock original extracted text — not verified OCR.',
    full_translation_sample: empty ? null : `Mock translation (${languageLabel}) — document text is not actually translated.`,
    missing_fields: empty ? ['action', 'due_at'] : ['金額', '正式な提出先'],
    next_steps: empty ? [] : ['内容を確認する', '必要ならSubtaskを編集してから保存する'],
    cautions: empty ? ['明確なActionがないため、Taskは作成していません。'] : ['これはMock結果です。実際の書類の義務や期限を確定するものではありません。'],
    warning: empty ? 'Mock result contains no candidates.' : 'Mock data only. Do not treat this as legal advice or a confirmed obligation.',
    candidates: empty
      ? []
      : [
          {
            candidate_key: goalCandidateKey,
            role: 'goal',
            parent_candidate_key: null,
            sort_order: 0,
            title: '申請書を提出する（Mock）',
            action: '必要事項と提出先を確認し、申請書を提出します。',
            important_note: 'これはAIが作った目標の例です。法的な完了判定ではありません。',
            category_code: 'administrative',
            importance_code: 'medium',
            due_at: '2026-11-21',
            due_at_locked: true,
            amount_minor: null,
            currency_code: null,
            billing_month: null,
            payment_detected: false,
            source_page_no: 1,
          },
          ...(singleAction ? [] : [
          {
            candidate_key: 'mock-subtask-1',
            role: 'subtask' as const,
            parent_candidate_key: goalCandidateKey,
            sort_order: 1,
            title: '申請書に記入する（Mock）',
            action: '申請書の必要事項を記入し、記入漏れがないか確認します。',
            important_note: '不足している書類がないか確認してください。',
            category_code: 'administrative',
            importance_code: 'low' as const,
            due_at: '2026-11-20',
            due_at_locked: false,
            amount_minor: null,
            currency_code: null,
            billing_month: null,
            payment_detected: false,
            source_page_no: Math.min(2, input.pageCount),
          },
          {
            candidate_key: 'mock-subtask-2',
            role: 'subtask' as const,
            parent_candidate_key: goalCandidateKey,
            sort_order: 2,
            title: '必要書類をそろえる（Mock）',
            action: '提出に必要な書類を確認し、不足があれば準備します。',
            important_note: '書類の不足は原文では確認していないため、実物を確認してください。',
            category_code: 'administrative',
            importance_code: 'low' as const,
            due_at: null,
            due_at_locked: false,
            amount_minor: null,
            currency_code: null,
            billing_month: null,
            payment_detected: false,
            source_page_no: Math.min(2, input.pageCount),
          },
          ]),
        ],
    page_count: input.pageCount,
  };
}
