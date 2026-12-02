import { api, ApiError, NetworkError, userFacingError } from '../api/client';
import type { AnalysisCandidate, AnalysisResult, AnalysisSessionResponse } from '../api/contracts';
import type { DocumentPage, DocumentTypeCode, ExplanationLanguage, MockAiCandidate, MockAiResult } from './types';

export const MAX_ANALYSIS_POLLS = 120;
export const ANALYSIS_POLL_INTERVAL_MS = 1500;

export type AnalysisDiagnosticPhase = 'form-data' | 'upload' | 'poll' | 'mock';

export type AnalysisDiagnostic = {
  phase: AnalysisDiagnosticPhase;
  errorType: string;
  errorMessage: string;
  errorCode: string;
  networkKind?: NetworkError['kind'];
  httpStatus?: number;
  pageCount: number;
};

export function createAnalysisFormData(pages: DocumentPage[], explanationLanguage: ExplanationLanguage, clientBatchId: string): FormData {
  const form = new FormData();
  pages.forEach((page, index) => {
    form.append('pages[]', { uri: page.uri, name: `page-${index + 1}.${page.format}`, type: page.format === 'png' ? 'image/png' : 'image/jpeg' } as unknown as Blob);
  });
  form.append('explanation_language', explanationLanguage);
  form.append('client_batch_id', clientBatchId);
  form.append('privacy_review_status', 'confirmed');
  return form;
}

function sourcePage(candidate: AnalysisCandidate): number | null {
  if (typeof candidate.source_page_no === 'number') return candidate.source_page_no;
  return candidate.source_page_nos?.[0] ?? null;
}

function candidateToReview(candidate: AnalysisCandidate, index: number): MockAiCandidate {
  return {
    candidate_key: candidate.candidate_key,
    role: candidate.role,
    parent_candidate_key: candidate.parent_candidate_key ?? null,
    sort_order: candidate.sort_order ?? index + 1,
    title: candidate.title,
    action: candidate.action ?? '',
    important_note: candidate.important_note ?? null,
    category_code: candidate.category_code ?? candidate.category ?? 'unknown',
    importance_code: candidate.importance_code ?? candidate.importance ?? 'unknown',
    due_at: candidate.due_at ?? candidate.due_date ?? null,
    due_at_locked: candidate.due_at_locked ?? candidate.role === 'goal',
    amount_minor: candidate.amount_minor ?? null,
    currency_code: candidate.currency_code ?? null,
    billing_month: candidate.billing_month ?? null,
    payment_detected: candidate.payment_detected ?? false,
    source_page_no: sourcePage(candidate),
  };
}

export function mapAnalysisResult(result: AnalysisResult, pageCount: number, explanationLanguage: ExplanationLanguage = result.explanation_language ?? 'ja_simple'): MockAiResult {
  const candidates = result.candidates.map(candidateToReview);
  const taskPlan = result.task_plan;
  return {
    mock: false,
    schema_version: 'kuralife-ai-result-v2',
    status: 'succeeded',
    document_type: result.document_type ?? taskPlan?.title ?? result.category ?? 'Document',
    task_plan: taskPlan ? {
      title: taskPlan.title,
      document_type_code: taskPlan.document_type_code as DocumentTypeCode,
      document_importance_code: taskPlan.document_importance_code,
      due_at: taskPlan.due_at ?? taskPlan.due_date ?? null,
      goal_candidate_key: taskPlan.goal_candidate_key ?? candidates.find((candidate) => candidate.role === 'goal')?.candidate_key ?? '',
    } : null,
    importance: result.importance ?? 'unknown',
    document_language: 'ja',
    explanation_language: explanationLanguage,
    explanation: result.document_summary ?? '',
    original_text_sample: null,
    full_translation_sample: null,
    missing_fields: [],
    next_steps: result.next_steps ?? [],
    cautions: result.cautions ?? [],
    warning: result.warnings?.[0] ?? null,
    warnings: result.warnings ?? [],
    candidates,
    page_count: pageCount,
  };
}

export async function pollAnalysisSession(token: string, sessionId: number | string, options: { maxPolls?: number; intervalMs?: number; sleep?: (ms: number) => Promise<void> } = {}): Promise<AnalysisSessionResponse> {
  const maxPolls = options.maxPolls ?? MAX_ANALYSIS_POLLS;
  const intervalMs = options.intervalMs ?? ANALYSIS_POLL_INTERVAL_MS;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  let latest: AnalysisSessionResponse | undefined;
  for (let poll = 0; poll < maxPolls; poll += 1) {
    latest = await api.analysis.get(token, sessionId);
    if (latest.status !== 'queued' && latest.status !== 'analyzing') return latest;
    if (poll < maxPolls - 1) await sleep(intervalMs);
  }
  throw Object.assign(new Error('ANALYSIS_POLL_TIMEOUT'), { code: 'ANALYSIS_POLL_TIMEOUT' });
}

export function analysisErrorMessage(error: unknown, translate?: (key: 'analysisExpired' | 'analysisTimeout' | 'analysisFailed') => string): string {
  const apiError = error as Partial<ApiError>;
  if (apiError.code === 'ANALYSIS_EXPIRED' || apiError.status === 410 || (error instanceof Error && error.message === 'ANALYSIS_EXPIRED')) return translate?.('analysisExpired') ?? 'This analysis session has expired. Capture the pages again to retry.';
  if (error instanceof Error && error.message === 'ANALYSIS_POLL_TIMEOUT') return translate?.('analysisTimeout') ?? 'The analysis is taking too long. Please retry from the page review screen.';
  return translate?.('analysisFailed') ?? 'The document could not be analyzed. Check the pages and retry.';
}

function redactDiagnosticText(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) return '';
  if (/[{}[\]<>]/.test(value)) return '[REDACTED]';
  return value
    .replace(/(?:bearer\s+|authorization\s*[:=]\s*|access[_-]?token\s*[:=]\s*|api[_-]?key\s*[:=]\s*|secret\s*[:=]\s*)[^\s,;]+/gi, '[REDACTED]')
    .replace(/(?:form[-_ ]?data|multipart|provider payload|raw payload)\s*(?:body|payload)?\s*[:=]\s*[^\s,;]*/gi, '[REDACTED]')
    .replace(/(?:file|content|data):[^\s,;]+/gi, '[REDACTED_URI]')
    .replace(/\b(?:https?:\/\/|file:\/\/|data:)[^\s,;]+/gi, '[REDACTED_URI]')
    .slice(0, 160);
}

function redactDiagnosticCode(value: unknown): string {
  const code = redactDiagnosticText(value);
  return /^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(code) ? code : code ? '[REDACTED]' : '';
}

export function getAnalysisDiagnostic(phase: AnalysisDiagnosticPhase, error: unknown, pageCount: number): AnalysisDiagnostic {
  const apiError = error as Partial<ApiError>;
  const networkError = error instanceof NetworkError ? error : undefined;
  const errorType = error instanceof Error ? error.name || 'Error' : typeof error;
  const diagnostic: AnalysisDiagnostic = {
    phase,
    errorType: redactDiagnosticCode(networkError?.nativeErrorType || errorType) || 'unknown',
    errorMessage: redactDiagnosticText(networkError?.nativeErrorMessage || (error instanceof Error ? error.message : undefined)),
    errorCode: redactDiagnosticCode(apiError.code),
    pageCount: Number.isFinite(pageCount) && pageCount >= 0 ? Math.floor(pageCount) : 0,
  };
  if (networkError) diagnostic.networkKind = networkError.kind;
  if (typeof apiError.status === 'number' && Number.isFinite(apiError.status)) diagnostic.httpStatus = apiError.status;
  return diagnostic;
}

export function warnAnalysisFailure(phase: AnalysisDiagnosticPhase, error: unknown, pageCount: number): void {
  const isDevelopment = (globalThis as typeof globalThis & { __DEV__?: boolean }).__DEV__;
  if (!isDevelopment) return;
  console.warn('[KuraLife] AI analysis failed', getAnalysisDiagnostic(phase, error, pageCount));
}

export function analysisFailureMessage(phase: AnalysisDiagnosticPhase, error: unknown, pageCount: number, translate?: (key: 'analysisExpired' | 'analysisTimeout' | 'analysisFailed') => string): string {
  const message = error instanceof ApiError ? userFacingError(error) : analysisErrorMessage(error, translate);
  const isDevelopment = (globalThis as typeof globalThis & { __DEV__?: boolean }).__DEV__;
  if (!isDevelopment) return message;
  const diagnostic = getAnalysisDiagnostic(phase, error, pageCount);
  const status = diagnostic.httpStatus === undefined ? '' : ` httpStatus=${diagnostic.httpStatus}`;
  const networkKind = diagnostic.networkKind === undefined ? '' : ` networkKind=${diagnostic.networkKind}`;
  return `${message}\n\n[DEV] phase=${diagnostic.phase} errorType=${diagnostic.errorType} errorMessage=${diagnostic.errorMessage || '[none]'} errorCode=${diagnostic.errorCode || '[none]'}${networkKind}${status} pageCount=${diagnostic.pageCount}`;
}
