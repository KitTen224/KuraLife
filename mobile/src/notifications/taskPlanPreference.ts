import type { TodoNotificationInput } from '../api/contracts';

export function getTaskPlanNotificationPreference(enabled: boolean): TodoNotificationInput | undefined {
  return enabled ? { enabled: true, lead_days: [3, 1] } : undefined;
}
