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

  it('loads every payment-record page for complete history actions', async () => {
    const pageOne = Array.from({ length: 20 }, (_, index) => ({ payment_record_id: index + 1 }));
    const pageTwo = [{ payment_record_id: 21 }];
    const fetchMock = jest.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: { payment_records: pageOne } }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: { payment_records: pageTwo } }) } as Response);

    const result = await api.paymentRecords.listAll('token');

    expect(result.payment_records).toHaveLength(21);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/payment-records?per_page=20');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/payment-records?per_page=20&page=2');
    fetchMock.mockRestore();
  });

  it('stops if a payment-record page repeats instead of advancing', async () => {
    const fullPage = Array.from({ length: 20 }, (_, index) => ({ payment_record_id: index + 1 }));
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { payment_records: fullPage } }),
    } as Response);

    await expect(api.paymentRecords.listAll('token')).rejects.toThrow('pagination repeated a page');
    expect(fetchMock).toHaveBeenCalledTimes(2);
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

  it('forwards per-ToDo notification settings and parses response summaries', async () => {
    const enabledNotification = { enabled: true, lead_days: [7, 1] as Array<1 | 3 | 7>, time: '09:00', timezone: 'Asia/Tokyo' };
    const disabledNotification = { enabled: false, lead_days: [3, 1] as Array<1 | 3 | 7>, time: '09:00', timezone: 'Asia/Tokyo' };
    const fetchMock = jest.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: { todo: { notification: enabledNotification } } }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: { todo: { notification: disabledNotification } } }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: { task_plan: { goal: { notification: enabledNotification }, subtasks: [{ notification: enabledNotification }] } } }) } as Response);

    const created = await api.todos.create('token', { title: 'Renew passport', notification: { enabled: true, lead_days: [7, 1] } }, 'todo-key');
    const updated = await api.todos.update('token', 42, { notification: { enabled: false } });
    const taskPlan = await api.taskPlans.create('token', {
      title: 'Passport renewal', document_type_code: 'other', document_importance_code: 'medium', due_at: null,
      notification: { enabled: true, lead_days: [7, 1] },
      goal: { title: 'Renew passport', action: 'Apply', important_note: null, category_code: 'other', importance_code: 'medium', due_at: null, source_page_no: null, amount_minor: null, currency_code: null, billing_month: null, payment_detected: false },
      subtasks: [],
    }, 'plan-key');

    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ title: 'Renew passport', notification: { enabled: true, lead_days: [7, 1] } });
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('Idempotency-Key')).toBe('todo-key');
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ notification: { enabled: false } });
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body))).toEqual(expect.objectContaining({ notification: { enabled: true, lead_days: [7, 1] } }));
    expect(new Headers(fetchMock.mock.calls[2]?.[1]?.headers).get('Idempotency-Key')).toBe('plan-key');
    expect(created.todo.notification).toEqual(enabledNotification);
    expect(updated.todo.notification).toEqual(disabledNotification);
    expect(taskPlan.task_plan.goal?.notification).toEqual(enabledNotification);
    expect(taskPlan.task_plan.subtasks[0]?.notification).toEqual(enabledNotification);
    fetchMock.mockRestore();
  });

  it('omits per-ToDo notification when it is not provided', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { todo: { notification: { enabled: false, lead_days: [3, 1], time: '09:00', timezone: 'Asia/Tokyo' } } } }),
    } as Response);

    await api.todos.create('token', { title: 'Unconfigured task' });
    await api.todos.update('token', 43, { title: 'Still unconfigured' });
    await api.taskPlans.create('token', {
      title: 'Unconfigured plan', document_type_code: 'other', document_importance_code: 'medium', due_at: null,
      goal: { title: 'Unconfigured goal', action: 'Review', important_note: null, category_code: 'other', importance_code: 'medium', due_at: null, source_page_no: null, amount_minor: null, currency_code: null, billing_month: null, payment_detected: false },
      subtasks: [],
    }, 'plan-key');

    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ title: 'Unconfigured task' });
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ title: 'Still unconfigured' });
    expect(JSON.parse(String(fetchMock.mock.calls[2]?.[1]?.body))).not.toHaveProperty('notification');
    fetchMock.mockRestore();
  });
});

describe('profile API', () => {
  it('loads and updates the saved UI language without changing the display name', async () => {
    const user = { user_id: '1', email: 'profile@example.com', display_name: 'Mina', ui_language: 'km', account_status: 'active' };
    const fetchMock = jest.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: { user } }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: { user: { ...user, ui_language: 'auto' } } }) } as Response);

    const loaded = await api.profile.get('token');
    const updated = await api.profile.update('token', { ui_language: 'auto' });

    expect(loaded.user.ui_language).toBe('km');
    expect(updated.user).toMatchObject({ display_name: 'Mina', ui_language: 'auto' });
    expect(fetchMock.mock.calls[1]?.[1]).toEqual(expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ ui_language: 'auto' }) }));
    fetchMock.mockRestore();
  });
});
