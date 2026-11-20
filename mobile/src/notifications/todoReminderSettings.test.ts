import {
  buildTodoReminderPayload,
  canConfigureTodoReminder,
  initialTodoReminderLeadDays,
  toggleTodoReminderLeadDay,
} from './todoReminderSettings';

describe('ToDo reminder settings', () => {
  it.each([
    [{ status_code: 'open', due_at: '2026-11-21' }, true],
    [{ status_code: 'open', due_at: null }, false],
    [{ status_code: 'completed', due_at: '2026-11-21' }, false],
  ] as const)('allows reminder settings only for open tasks with a due date: %p', (todo, expected) => {
    expect(canConfigureTodoReminder(todo)).toBe(expected);
  });

  it('uses the default lead days when the saved summary has none', () => {
    expect(initialTodoReminderLeadDays([])).toEqual([3, 1]);
  });

  it('preserves the saved lead-day selection order', () => {
    expect(initialTodoReminderLeadDays([7, 1])).toEqual([7, 1]);
  });

  it('adds an allowed day when fewer than two are selected', () => {
    expect(toggleTodoReminderLeadDay([3], 7)).toEqual([3, 7]);
  });

  it('removes a selected day when another remains selected', () => {
    expect(toggleTodoReminderLeadDay([3, 7], 7)).toEqual([3]);
  });

  it('keeps at least one selected day', () => {
    expect(toggleTodoReminderLeadDay([3], 3)).toEqual([3]);
  });

  it('keeps at most two selected days', () => {
    expect(toggleTodoReminderLeadDay([3, 1], 7)).toEqual([3, 1]);
  });

  it('builds the notification-only update payload with selected days', () => {
    expect(buildTodoReminderPayload(true, [7, 1])).toEqual({ enabled: true, lead_days: [7, 1] });
    expect(buildTodoReminderPayload(false, [3])).toEqual({ enabled: false, lead_days: [3] });
  });
});
