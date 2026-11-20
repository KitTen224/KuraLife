import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { api, ApiError, userFacingError } from '../api/client';
import type { UserSummary } from '../api/contracts';
import { tokenStorage } from './tokenStorage';
import { revokeCurrentDevice } from '../notifications/device';
import type { UiLanguagePreference } from '../localization/types';

type AuthStatus = 'checking' | 'authenticated' | 'signed_out' | 'unavailable';

type AuthContextValue = {
  status: AuthStatus;
  token: string | null;
  user: UserSummary | null;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, confirmation: string, displayName: string) => Promise<void>;
  updateProfile: (changes: { display_name?: string | null; ui_language?: UiLanguagePreference }) => Promise<void>;
  signOut: () => Promise<void>;
  retrySession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const restoreSession = useCallback(async () => {
    setStatus('checking');
    setError(null);
    const savedToken = await tokenStorage.get();
    if (!savedToken) {
      setStatus('signed_out');
      return;
    }

    try {
      const result = await api.auth.session(savedToken);
      setToken(savedToken);
      setUser(result.user);
      setStatus('authenticated');
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        await tokenStorage.clear();
        setToken(null);
        setUser(null);
        setStatus('signed_out');
        return;
      }
      setToken(savedToken);
      setStatus('unavailable');
      setError(userFacingError(reason));
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const applyAuth = useCallback(async (payload: { access_token: string; user: UserSummary }) => {
    await tokenStorage.set(payload.access_token);
    setToken(payload.access_token);
    setUser(payload.user);
    setError(null);
    setStatus('authenticated');
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      await applyAuth(await api.auth.login({ email, password }));
    } catch (reason) {
      const message = userFacingError(reason);
      setError(message);
      throw reason;
    }
  }, [applyAuth]);

  const register = useCallback(async (email: string, password: string, confirmation: string, displayName: string) => {
    setError(null);
    try {
      await applyAuth(await api.auth.register({ email, password, password_confirmation: confirmation, display_name: displayName || undefined }));
    } catch (reason) {
      const message = userFacingError(reason);
      setError(message);
      throw reason;
    }
  }, [applyAuth]);

  const updateProfile = useCallback(async (changes: { display_name?: string | null; ui_language?: UiLanguagePreference }) => {
    if (!token) return;
    const result = await api.profile.update(token, changes);
    setUser(result.user);
  }, [token]);

  const signOut = useCallback(async () => {
    const currentToken = token;
    try {
      if (currentToken) {
        try { await revokeCurrentDevice(currentToken); } catch { /* Local sign-out must not depend on device revoke. */ }
        await api.auth.logout(currentToken);
      }
    } catch {
      // Local token removal is still required when the server is unreachable or the token is already revoked.
    } finally {
      await tokenStorage.clear();
      setToken(null);
      setUser(null);
      setError(null);
      setStatus('signed_out');
    }
  }, [token]);

  const value = useMemo<AuthContextValue>(() => ({
    status, token, user, error, signIn, register, updateProfile, signOut, retrySession: restoreSession,
  }), [status, token, user, error, signIn, register, updateProfile, signOut, restoreSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
