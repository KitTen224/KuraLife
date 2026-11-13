import { ApiError, api, NetworkError, userFacingError } from './client';

describe('API error normalization', () => {
  it('maps rate limiting to a retryable user message', () => {
    expect(userFacingError(new ApiError(429, 'AUTH_RATE_LIMITED', 'Rate limited'))).toContain('wait');
  });

  it('maps network failures without exposing request internals', () => {
    expect(userFacingError(new Error('NETWORK_ERROR'))).toContain('connect');
    expect(userFacingError(new Error('secret-token'))).not.toContain('secret-token');
  });

  it('normalizes a native fetch rejection while retaining only dev diagnostics', async () => {
    const runtime = globalThis as typeof globalThis & { __DEV__?: boolean };
    const previousDev = runtime.__DEV__;
    runtime.__DEV__ = true;
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Bearer secret-token file:///private/photo.jpg'));

    await expect(api.analysis.create('token', new FormData())).rejects.toMatchObject({
      name: 'NetworkError',
      message: 'NETWORK_ERROR',
      kind: 'fetch',
      nativeErrorType: 'TypeError',
      nativeErrorMessage: 'Bearer secret-token file:///private/photo.jpg',
    });
    fetchMock.mockRestore();
    runtime.__DEV__ = previousDev;
  });

  it('normalizes an aborted request as a timeout without exposing native details to users', async () => {
    const runtime = globalThis as typeof globalThis & { __DEV__?: boolean };
    const previousDev = runtime.__DEV__;
    runtime.__DEV__ = true;
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted with secret-token'), { name: 'AbortError' })));
    }));
    jest.useFakeTimers();

    const request = api.analysis.create('token', new FormData());
    jest.advanceTimersByTime(30000);
    await expect(request).rejects.toMatchObject({ name: 'NetworkError', message: 'NETWORK_ERROR', kind: 'timeout' });
    expect(userFacingError(new NetworkError('timeout', new Error('secret-token')))).toContain('connect');
    fetchMock.mockRestore();
    jest.useRealTimers();
    runtime.__DEV__ = previousDev;
  });

  it('includes safe validation details in the user-facing error', () => {
    expect(userFacingError(new ApiError(422, 'VALIDATION_ERROR', 'Validation failed.', { title: ['The title field is required.'] }))).toContain('The title field is required.');
  });
});
