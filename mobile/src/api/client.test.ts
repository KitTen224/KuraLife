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

  it('uses same-session retry and cancel endpoints', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { analysis_session_id: 'session-1', status: 'queued', retry_count: 1 } }),
    } as Response);

    await api.analysis.retry('token', 'session-1');
    await api.analysis.cancel('token', 'session-1');

    expect(fetchMock).toHaveBeenNthCalledWith(1, expect.anything(), expect.objectContaining({ method: 'POST' }));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/analysis-sessions/session-1/retry');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/analysis-sessions/session-1');
    expect(fetchMock.mock.calls[1]?.[1]).toEqual(expect.objectContaining({ method: 'DELETE' }));
    fetchMock.mockRestore();
  });

  it('uses recurring payment schedule endpoints', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { payment_schedules: [] } }),
    } as Response);

    await api.paymentSchedules.list('token');
    await api.paymentRecords.create('token', {
      record_title: 'Rent April',
      category_code: 'housing',
      billing_month: '2026-04',
      payment_state: 'paid_by_user',
      payment_schedule_id: 7,
    });
    await api.paymentSchedules.create('token', {
      schedule_title: 'Rent',
      category_code: 'housing',
      payment_method: 'bank_transfer',
      start_month: '2026-04',
      end_month: '2027-03',
    });
    await api.paymentSchedules.update('token', 7, { end_month: '2027-04' });
    await api.paymentSchedules.delete('token', 7);
    await api.paymentRecords.list('token');

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/payment-schedules');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/payment-records');
    expect(fetchMock.mock.calls[2]?.[1]).toEqual(expect.objectContaining({ method: 'POST' }));
    expect(String(fetchMock.mock.calls[3]?.[0])).toContain('/payment-schedules/7');
    expect(fetchMock.mock.calls[4]?.[1]).toEqual(expect.objectContaining({ method: 'DELETE' }));
    expect(String(fetchMock.mock.calls[5]?.[0])).toContain('/payment-records?per_page=20');
    fetchMock.mockRestore();
  });

  it('uses notification settings and device request shapes', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { notification_settings: { app_notification_enabled: true, lead_days: [3, 1], time: '09:00', timezone: 'Asia/Tokyo' } } }),
    } as Response);

    await api.notifications.settings.get('token');
    await api.notifications.settings.update('token', false);
    await api.notifications.devices.register('token', {
      installation_key: 'installation-key-123456', platform: 'android', os_permission_status: 'granted', push_token: 'native-token',
    });
    await api.notifications.devices.revoke('token', 42);

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/me/notification-settings');
    expect(fetchMock.mock.calls[1]?.[1]).toEqual(expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ app_notification_enabled: false }) }));
    expect(fetchMock.mock.calls[2]?.[1]).toEqual(expect.objectContaining({ method: 'POST', body: JSON.stringify({
      installation_key: 'installation-key-123456', platform: 'android', os_permission_status: 'granted', push_token: 'native-token',
    }) }));
    expect(String(fetchMock.mock.calls[3]?.[0])).toContain('/me/devices/42');
    expect(fetchMock.mock.calls[3]?.[1]).toEqual(expect.objectContaining({ method: 'DELETE' }));
    fetchMock.mockRestore();
  });
});
