import { ApiError } from '../api/client';
import type { Dashboard } from '../api/contracts';

export type HomeTab = 'ToDo' | 'Payments';

export function startHomeDocumentFlow(reset: () => void, navigate: () => void): void {
  reset();
  navigate();
}

export function openHomeTab(screen: HomeTab, navigate: (screen: HomeTab) => void): void {
  navigate(screen);
}

export async function loadHomeDashboard(options: {
  token?: string | null;
  isRefresh?: boolean;
  getDashboard: (token: string) => Promise<Dashboard>;
  signOut: () => Promise<void>;
  setDashboard: (dashboard: Dashboard) => void;
  setLoading: (loading: boolean) => void;
  setRefreshing: (refreshing: boolean) => void;
  setError: (error: string | undefined) => void;
  toUserMessage: (error: unknown) => string;
}): Promise<void> {
  const { token, isRefresh = false, getDashboard, signOut, setDashboard, setLoading, setRefreshing, setError, toUserMessage } = options;
  if (!token) return;

  if (isRefresh) setRefreshing(true); else setLoading(true);
  setError(undefined);
  try {
    setDashboard(await getDashboard(token));
  } catch (reason) {
    if (reason instanceof ApiError && reason.status === 401) await signOut();
    else setError(toUserMessage(reason));
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
}

const importancePresentation = {
  high: { label: 'High', color: '#B42318', backgroundColor: '#FDECEC' },
  medium: { label: 'Medium', color: '#9A5B00', backgroundColor: '#FFF3DF' },
  low: { label: 'Low', color: '#1558B0', backgroundColor: '#EAF3FF' },
  unknown: { label: 'Unknown', color: '#1558B0', backgroundColor: '#EAF3FF' },
} as const;

export function getImportancePresentation(importance: string) {
  return importancePresentation[importance as keyof typeof importancePresentation] ?? importancePresentation.unknown;
}
