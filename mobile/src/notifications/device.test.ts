import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { api } from '../api/client';
import { getInstallationKey, readPermission, syncDevice, syncAfterFirstTodoSave, notificationStorageKeys } from './device';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
}));

describe('notification device foundation', () => {
  beforeEach(() => jest.restoreAllMocks());

  function useMemorySecureStore() {
    const values = new Map<string, string>();
    jest.spyOn(SecureStore, 'getItemAsync').mockImplementation(async (key) => values.get(key) ?? null);
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (key, value) => { values.set(key, value); });
    jest.spyOn(SecureStore, 'deleteItemAsync').mockImplementation(async (key) => { values.delete(key); });
    return values;
  }

  it('persists and reuses one installation key', async () => {
    const values = new Map<string, string>();
    jest.spyOn(SecureStore, 'getItemAsync').mockImplementation(async (key) => values.get(key) ?? null);
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (key, value) => { values.set(key, value); });

    const first = await getInstallationKey();
    const second = await getInstallationKey();
    expect(first).toBe(second);
    expect(first.length).toBeGreaterThanOrEqual(16);
    expect(values.has(notificationStorageKeys.INSTALLATION_KEY)).toBe(true);
  });

  it.each([
    [{ status: 'undetermined' }, 'undetermined'],
    [{ status: 'denied' }, 'denied'],
    [{ status: 'granted' }, 'granted'],
    [{ status: 'granted', ios: { status: 'provisional' } }, 'provisional'],
  ])('maps permission %j to %s', async (nativePermission, expected) => {
    jest.spyOn(Notifications, 'getPermissionsAsync').mockResolvedValue(nativePermission as Notifications.NotificationPermissionsStatus);
    await expect(readPermission()).resolves.toMatchObject({ status: expected });
  });

  it('sends the approved device registration shape', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue(null);
    jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    jest.spyOn(Notifications, 'getDevicePushTokenAsync').mockResolvedValue({ type: 'apns', data: 'native-token' } as never);
    jest.spyOn(api.notifications.devices, 'register').mockResolvedValue({ device: { device_id: 7, platform: 'ios', os_permission_status: 'provisional', revoked_at: null } });

    await syncDevice('auth-token', { status: 'provisional', canRegister: true });
    expect(api.notifications.devices.register).toHaveBeenCalledWith('auth-token', expect.objectContaining({
      installation_key: expect.any(String), platform: expect.any(String), os_permission_status: 'provisional', push_token: 'native-token',
    }));
  });

  it('prompts once per user on this installation and silently syncs on later saves', async () => {
    useMemorySecureStore();
    jest.spyOn(Notifications, 'requestPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
    jest.spyOn(Notifications, 'getPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
    jest.spyOn(Notifications, 'getDevicePushTokenAsync').mockResolvedValue({ type: 'apns', data: 'native-token' } as never);
    const register = jest.spyOn(api.notifications.devices, 'register').mockResolvedValue({ device: { device_id: 7, platform: 'ios', os_permission_status: 'granted', revoked_at: null } });

    await syncAfterFirstTodoSave('auth-token', 'user-1');
    await syncAfterFirstTodoSave('auth-token', 'user-1');
    await syncAfterFirstTodoSave('auth-token', 'user-2');

    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(2);
    expect(Notifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledTimes(3);
  });

  it('registers denied permission without requesting or sending a push token', async () => {
    useMemorySecureStore();
    jest.spyOn(Notifications, 'requestPermissionsAsync').mockResolvedValue({ status: 'denied' } as Notifications.NotificationPermissionsStatus);
    const getPushToken = jest.spyOn(Notifications, 'getDevicePushTokenAsync');
    const register = jest.spyOn(api.notifications.devices, 'register').mockResolvedValue({ device: { device_id: 8, platform: 'ios', os_permission_status: 'denied', revoked_at: null } });

    await expect(syncAfterFirstTodoSave('auth-token', 'user-1')).resolves.toBeUndefined();

    expect(getPushToken).not.toHaveBeenCalled();
    expect(register).toHaveBeenCalledWith('auth-token', expect.objectContaining({
      installation_key: expect.any(String),
      platform: expect.any(String),
      os_permission_status: 'denied',
    }));
    const payload = register.mock.calls[0]?.[1];
    expect(payload).toBeDefined();
    expect(payload).not.toHaveProperty('push_token');
  });

  it.each<[string, { status: string } | null]>([
    ['undetermined', { status: 'undetermined' }],
    ['unavailable', null],
  ])('%s permission stays client-side and a later save retries silently', async (_label, initialPermission) => {
    useMemorySecureStore();
    const requestPermission = jest.spyOn(Notifications, 'requestPermissionsAsync');
    if (initialPermission) {
      requestPermission.mockResolvedValue(initialPermission as unknown as Notifications.NotificationPermissionsStatus);
    } else {
      requestPermission.mockRejectedValue(new Error('permission unavailable'));
    }
    jest.spyOn(Notifications, 'getPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
    jest.spyOn(Notifications, 'getDevicePushTokenAsync').mockResolvedValue({ type: 'apns', data: 'native-token' } as never);
    const register = jest.spyOn(api.notifications.devices, 'register').mockResolvedValue({ device: { device_id: 9, platform: 'ios', os_permission_status: 'granted', revoked_at: null } });

    await expect(syncAfterFirstTodoSave('auth-token', 'user-1')).resolves.toBeUndefined();
    expect(register).not.toHaveBeenCalled();
    expect(Notifications.getDevicePushTokenAsync).not.toHaveBeenCalled();

    await expect(syncAfterFirstTodoSave('auth-token', 'user-1')).resolves.toBeUndefined();
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledTimes(1);
  });

  it('resolves after a device API failure and silently retries on a later save', async () => {
    useMemorySecureStore();
    jest.spyOn(Notifications, 'requestPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
    jest.spyOn(Notifications, 'getPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
    jest.spyOn(Notifications, 'getDevicePushTokenAsync').mockResolvedValue({ type: 'apns', data: 'native-token' } as never);
    const register = jest.spyOn(api.notifications.devices, 'register')
      .mockRejectedValueOnce(new Error('device API unavailable'))
      .mockResolvedValueOnce({ device: { device_id: 10, platform: 'ios', os_permission_status: 'granted', revoked_at: null } });

    await expect(syncAfterFirstTodoSave('auth-token', 'user-1')).resolves.toBeUndefined();
    await expect(syncAfterFirstTodoSave('auth-token', 'user-1')).resolves.toBeUndefined();

    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledTimes(2);
  });

  it('silently retries when a granted permission has no push token yet', async () => {
    useMemorySecureStore();
    jest.spyOn(Notifications, 'requestPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
    jest.spyOn(Notifications, 'getPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
    const getPushToken = jest.spyOn(Notifications, 'getDevicePushTokenAsync')
      .mockRejectedValueOnce(new Error('native token unavailable'))
      .mockResolvedValueOnce({ type: 'apns', data: 'native-token' } as never);
    const register = jest.spyOn(api.notifications.devices, 'register').mockResolvedValue({ device: { device_id: 11, platform: 'ios', os_permission_status: 'granted', revoked_at: null } });

    await expect(syncAfterFirstTodoSave('auth-token', 'user-1')).resolves.toBeUndefined();
    expect(register).not.toHaveBeenCalled();

    await expect(syncAfterFirstTodoSave('auth-token', 'user-1')).resolves.toBeUndefined();

    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(getPushToken).toHaveBeenCalledTimes(2);
    expect(register).toHaveBeenCalledWith('auth-token', expect.objectContaining({
      installation_key: expect.any(String),
      platform: expect.any(String),
      os_permission_status: 'granted',
      push_token: 'native-token',
    }));
  });
});
