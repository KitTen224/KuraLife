import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { api } from '../api/client';
import { getInstallationKey, readPermission, syncDevice, notificationStorageKeys } from './device';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
}));

describe('notification device foundation', () => {
  beforeEach(() => jest.restoreAllMocks());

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
});
