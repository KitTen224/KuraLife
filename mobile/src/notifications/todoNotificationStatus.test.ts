import { todoNotificationStatusLabel } from './todoNotificationStatus';

describe('todoNotificationStatusLabel', () => {
  it.each([
    [true, 'Reminders on'],
    [false, 'Reminders off'],
  ] as const)('maps enabled=%s to %s', (enabled, expected) => {
    expect(todoNotificationStatusLabel(enabled)).toBe(expected);
  });
});
