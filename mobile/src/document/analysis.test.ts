import { analysisFailureMessage, createAnalysisFormData, getAnalysisDiagnostic, mapAnalysisResult, pollAnalysisSession, warnAnalysisFailure } from './analysis';
import { api, NetworkError } from '../api/client';

describe('document analysis integration helpers', () => {
  it('maps backend dates, page references, warnings, and a nullable task plan', () => {
    const result = mapAnalysisResult({
      document_summary: 'Explain this notice.',
      document_type: 'Official notice',
      explanation_language: 'vi',
      importance: 'medium',
      warnings: ['Confirm the deadline.'],
      task_plan: null,
      candidates: [{ candidate_key: 'c1', role: 'standalone', title: 'Send form', due_date: '2026-12-01', source_page_nos: [2], category_code: 'administrative' }],
    }, 2);
    expect(result.task_plan).toBeNull();
    expect(result.candidates[0]).toMatchObject({ due_at: '2026-12-01', source_page_no: 2, category_code: 'administrative' });
    expect(result.warnings).toEqual(['Confirm the deadline.']);
  });

  it('builds the required multipart fields without a JSON header concern', () => {
    const form = createAnalysisFormData([{ id: '1', uri: 'file:///a.jpg', width: 1, height: 1, format: 'jpg', capturedAt: 'now' }], 'ja_simple', 'batch-1');
    expect(form.get('explanation_language')).toBe('ja_simple');
    expect(form.get('client_batch_id')).toBe('batch-1');
    expect(form.get('privacy_review_status')).toBe('confirmed');
    expect(form.get('pages[]')).toBeTruthy();
  });

  it('polls only while queued or analyzing and stops at result', async () => {
    const get = jest.spyOn(api.analysis, 'get')
      .mockResolvedValueOnce({ analysis_session_id: 7, status: 'queued' })
      .mockResolvedValueOnce({ analysis_session_id: 7, status: 'result', result: null });
    await expect(pollAnalysisSession('token', 7, { intervalMs: 0, sleep: async () => undefined })).resolves.toMatchObject({ status: 'result' });
    expect(get).toHaveBeenCalledTimes(2);
    get.mockRestore();
  });

  it('warns with safe development metadata only', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const runtime = globalThis as typeof globalThis & { __DEV__?: boolean };
    const previousDev = runtime.__DEV__;
    runtime.__DEV__ = true;
    warnAnalysisFailure('upload', Object.assign(new Error('Bearer secret file:///private/photo.jpg'), {
      code: 'UPLOAD_FAILED',
      status: 413,
    }), 2);
    expect(warn).toHaveBeenCalledWith('[KuraLife] AI analysis failed', expect.objectContaining({
      phase: 'upload',
      errorType: 'Error',
      errorMessage: '[REDACTED] [REDACTED_URI]',
      errorCode: 'UPLOAD_FAILED',
      httpStatus: 413,
      pageCount: 2,
    }));
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secret');
    expect(JSON.stringify(warn.mock.calls)).not.toContain('photo.jpg');
    runtime.__DEV__ = previousDev;
    warn.mockRestore();
  });

  it('distinguishes native fetch failures from timeout and redacts native details', () => {
    const runtime = globalThis as typeof globalThis & { __DEV__?: boolean };
    const previousDev = runtime.__DEV__;
    runtime.__DEV__ = true;
    const fetchDiagnostic = getAnalysisDiagnostic('upload', new NetworkError('fetch', Object.assign(new Error('Bearer secret file:///private/photo.jpg'), { name: 'TypeError' })), 1);
    const timeoutDiagnostic = getAnalysisDiagnostic('upload', new NetworkError('timeout', new Error('aborted with secret=token')), 1);

    expect(fetchDiagnostic).toMatchObject({ errorType: 'TypeError', errorMessage: '[REDACTED] [REDACTED_URI]', networkKind: 'fetch' });
    expect(timeoutDiagnostic).toMatchObject({ errorType: 'Error', errorMessage: 'aborted with [REDACTED]', networkKind: 'timeout' });
    expect(JSON.stringify({ fetchDiagnostic, timeoutDiagnostic })).not.toContain('secret');
    expect(JSON.stringify({ fetchDiagnostic, timeoutDiagnostic })).not.toContain('photo.jpg');
    runtime.__DEV__ = previousDev;
  });

  it('surfaces safe development metadata but preserves the production message', () => {
    const runtime = globalThis as typeof globalThis & { __DEV__?: boolean };
    const previousDev = runtime.__DEV__;
    const error = Object.assign(new Error('provider failed'), { code: 'POLL_FAILED', status: 502 });

    runtime.__DEV__ = true;
    expect(analysisFailureMessage('poll', error, 3)).toBe('The document could not be analyzed. Check the pages and retry.\n\n[DEV] phase=poll errorType=Error errorMessage=provider failed errorCode=POLL_FAILED httpStatus=502 pageCount=3');

    runtime.__DEV__ = false;
    expect(analysisFailureMessage('poll', error, 3)).toBe('The document could not be analyzed. Check the pages and retry.');
    runtime.__DEV__ = previousDev;
  });

  it('includes the network kind in the development upload diagnostic', () => {
    const runtime = globalThis as typeof globalThis & { __DEV__?: boolean };
    const previousDev = runtime.__DEV__;
    runtime.__DEV__ = true;
    expect(analysisFailureMessage('upload', new NetworkError('timeout', new Error('aborted')), 1)).toContain('networkKind=timeout');
    runtime.__DEV__ = previousDev;
  });
});
