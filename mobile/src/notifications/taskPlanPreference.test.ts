import { getTaskPlanNotificationPreference } from './taskPlanPreference';

describe('Task Plan notification preference', () => {
  it('omits the notification property when the checkbox is unchecked', () => {
    expect(getTaskPlanNotificationPreference(false)).toBeUndefined();
  });

  it('uses the confirmed default lead days when the checkbox is checked', () => {
    expect(getTaskPlanNotificationPreference(true)).toEqual({ enabled: true, lead_days: [3, 1] });
  });
});
