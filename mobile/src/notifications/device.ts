import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from '../api/client';
import type { NotificationPermissionStatus, UserDevice } from '../api/contracts';

const INSTALLATION_KEY = 'kuralife.notification-installation-key';
const DEVICE_ID_KEY = 'kuralife.notification-device-id';
const FIRST_TODO_SAVE_KEY_PREFIX = 'kuralife.notification-first-todo-save.';

const firstTodoSaveInFlight = new Set<string>();

export type MobilePermissionStatus = NotificationPermissionStatus | 'undetermined' | 'unavailable';

export type PermissionSnapshot = {
  status: MobilePermissionStatus;
  canRegister: boolean;
};

function newInstallationKey(): string {
  return `kuralife-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 18)}`;
}

function encodeSecureStoreKeyPart(value: string): string {
  // Encode UTF-16 code units to fixed-width hexadecimal so the result is
  // limited to SecureStore's allowed characters and remains collision-free.
  let encoded = '';
  for (let index = 0; index < value.length; index += 1) {
    encoded += value.charCodeAt(index).toString(16).padStart(4, '0');
  }
  return encoded;
}

export async function getInstallationKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(INSTALLATION_KEY);
  if (existing) return existing;
  const created = newInstallationKey();
  await SecureStore.setItemAsync(INSTALLATION_KEY, created);
  return created;
}

function mapPermission(permission: Notifications.NotificationPermissionsStatus): MobilePermissionStatus {
  const iosStatus = String(permission.ios?.status ?? '').toLowerCase();
  if (iosStatus === 'provisional' || iosStatus === '3') return 'provisional';
  if (String(permission.status) === 'granted') return 'granted';
  if (String(permission.status) === 'denied') return 'denied';
  return 'undetermined';
}

export async function readPermission(): Promise<PermissionSnapshot> {
  try {
    const permission = await Notifications.getPermissionsAsync();
    const status = mapPermission(permission);
    return { status, canRegister: status === 'granted' || status === 'provisional' };
  } catch {
    return { status: 'unavailable', canRegister: false };
  }
}

export async function requestPermission(): Promise<PermissionSnapshot> {
  try {
    const permission = await Notifications.requestPermissionsAsync();
    const status = mapPermission(permission);
    return { status, canRegister: status === 'granted' || status === 'provisional' };
  } catch {
    return { status: 'unavailable', canRegister: false };
  }
}

async function getNativePushToken(): Promise<string | undefined> {
  try {
    const token = await Notifications.getDevicePushTokenAsync();
    return typeof token.data === 'string' ? token.data : undefined;
  } catch {
    return undefined;
  }
}

export async function syncDevice(token: string, permission?: PermissionSnapshot): Promise<{ device: UserDevice | null; tokenUnavailable: boolean }> {
  permission ??= await readPermission();
  if (permission.status === 'unavailable' || permission.status === 'undetermined') return { device: null, tokenUnavailable: true };
  const installationKey = await getInstallationKey();
  if (permission.status === 'denied') {
    const result = await api.notifications.devices.register(token, {
      installation_key: installationKey,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      os_permission_status: 'denied',
    });
    await SecureStore.setItemAsync(DEVICE_ID_KEY, String(result.device.device_id));
    return { device: result.device, tokenUnavailable: false };
  }

  const pushToken = await getNativePushToken();
  if (!pushToken) return { device: null, tokenUnavailable: true };
  const result = await api.notifications.devices.register(token, {
    installation_key: installationKey,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    os_permission_status: permission.status === 'provisional' ? 'provisional' : 'granted',
    push_token: pushToken,
  });
  await SecureStore.setItemAsync(DEVICE_ID_KEY, String(result.device.device_id));
  return { device: result.device, tokenUnavailable: false };
}

export async function revokeCurrentDevice(token: string): Promise<void> {
  const deviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (!deviceId) return;
  await api.notifications.devices.revoke(token, Number(deviceId));
  await SecureStore.deleteItemAsync(DEVICE_ID_KEY);
}

/**
 * Runs after a durable ToDo/Task Plan save. Permission prompting is one-shot
 * per account on this installation; device synchronization remains retryable
 * on later saves without prompting again.
 */
export async function syncAfterFirstTodoSave(token: string, userId: string): Promise<void> {
  const markerKey = `${FIRST_TODO_SAVE_KEY_PREFIX}${encodeSecureStoreKeyPart(userId)}`;
  if (firstTodoSaveInFlight.has(markerKey)) return;
  firstTodoSaveInFlight.add(markerKey);

  try {
    const alreadyRequested = await SecureStore.getItemAsync(markerKey);
    let permission: PermissionSnapshot;
    if (alreadyRequested) {
      permission = await readPermission();
    } else {
      // Set the marker before opening the OS prompt so concurrent saves cannot
      // produce duplicate prompts. A later save can still retry device sync.
      await SecureStore.setItemAsync(markerKey, '1');
      permission = await requestPermission();
    }
    await syncDevice(token, permission);
  } catch {
    // Notification setup is ancillary to the already successful ToDo save.
  } finally {
    firstTodoSaveInFlight.delete(markerKey);
  }
}

export const notificationStorageKeys = { INSTALLATION_KEY, DEVICE_ID_KEY, FIRST_TODO_SAVE_KEY_PREFIX };
