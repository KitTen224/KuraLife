import { ApiError } from '../api/client';
import type { Dashboard } from '../api/contracts';
import { getImportancePresentation, loadHomeDashboard, openHomeTab, startHomeDocumentFlow } from './homeBehavior';

const dashboard = {} as Dashboard;

function state() {
  return {
    getDashboard: jest.fn().mockResolvedValue(dashboard),
    signOut: jest.fn().mockResolvedValue(undefined),
    setDashboard: jest.fn(),
    setLoading: jest.fn(),
    setRefreshing: jest.fn(),
    setError: jest.fn(),
    toUserMessage: jest.fn().mockReturnValue('Load failed'),
  };
}

describe('Home actions', () => {
  it('resets the document flow before opening DocumentPreparation', () => {
    const events: string[] = [];
    startHomeDocumentFlow(() => events.push('reset'), () => events.push('navigate:DocumentPreparation'));
    expect(events).toEqual(['reset', 'navigate:DocumentPreparation']);
  });

  it.each(['ToDo', 'Payments'] as const)('opens the %s tab from its Home link', (screen) => {
    const navigate = jest.fn();
    openHomeTab(screen, navigate);
    expect(navigate).toHaveBeenCalledWith(screen);
  });
});

describe('Home dashboard state', () => {
  it('loads data and clears loading/error state', async () => {
    const s = state();
    await loadHomeDashboard({ ...s, token: 'token' });
    expect(s.getDashboard).toHaveBeenCalledWith('token');
    expect(s.setDashboard).toHaveBeenCalledWith(dashboard);
    expect(s.setError).toHaveBeenCalledWith(undefined);
    expect(s.setLoading).toHaveBeenCalledWith(false);
    expect(s.setRefreshing).toHaveBeenCalledWith(false);
  });

  it('uses the refresh state and exposes retryable failures', async () => {
    const s = state();
    s.getDashboard.mockRejectedValue(new Error('offline'));
    await loadHomeDashboard({ ...s, token: 'token', isRefresh: true });
    expect(s.setRefreshing).toHaveBeenNthCalledWith(1, true);
    expect(s.setError).toHaveBeenCalledWith('Load failed');
    expect(s.setLoading).toHaveBeenCalledWith(false);
    expect(s.setRefreshing).toHaveBeenLastCalledWith(false);
  });

  it('can retry a failed initial load and render the recovered dashboard', async () => {
    const s = state();
    s.getDashboard.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(dashboard);
    await loadHomeDashboard({ ...s, token: 'token' });
    await loadHomeDashboard({ ...s, token: 'token' });
    expect(s.getDashboard).toHaveBeenCalledTimes(2);
    expect(s.setDashboard).toHaveBeenCalledWith(dashboard);
    expect(s.setError).toHaveBeenLastCalledWith(undefined);
  });

  it('signs out on 401 and always ends loading state', async () => {
    const s = state();
    s.getDashboard.mockRejectedValue(new ApiError(401, 'UNAUTHENTICATED', 'Unauthorized'));
    await loadHomeDashboard({ ...s, token: 'expired' });
    expect(s.signOut).toHaveBeenCalledTimes(1);
    expect(s.setError).not.toHaveBeenCalledWith('Load failed');
    expect(s.setLoading).toHaveBeenLastCalledWith(false);
  });

  it('does not call the API without a token', async () => {
    const s = state();
    await loadHomeDashboard({ ...s, token: undefined });
    expect(s.getDashboard).not.toHaveBeenCalled();
    expect(s.setLoading).not.toHaveBeenCalled();
  });
});

describe('importance display fallback', () => {
  it('maps known importance and unknown values', () => {
    expect(getImportancePresentation('high')).toEqual({ label: 'High', color: '#B42318', backgroundColor: '#FDECEC' });
    expect(getImportancePresentation('unexpected')).toEqual({ label: 'Unknown', color: '#1558B0', backgroundColor: '#EAF3FF' });
  });
});
