import type { Todo, TodoNotificationInput } from '../api/contracts';

export const TODO_REMINDER_LEAD_DAY_OPTIONS = [1, 3, 7] as const;
export const DEFAULT_TODO_REMINDER_LEAD_DAYS = [3, 1] as const;

export type TodoReminderLeadDay = (typeof TODO_REMINDER_LEAD_DAY_OPTIONS)[number];

export function canConfigureTodoReminder(todo: Pick<Todo, 'status_code' | 'due_at'>): boolean {
  return todo.status_code === 'open' && todo.due_at !== null;
}

export function initialTodoReminderLeadDays(leadDays: readonly number[]): TodoReminderLeadDay[] {
  const selected = leadDays.filter(
    (day): day is TodoReminderLeadDay => TODO_REMINDER_LEAD_DAY_OPTIONS.includes(day as TodoReminderLeadDay),
  ).filter((day, index, days) => days.indexOf(day) === index).slice(0, 2);
  return selected.length > 0 ? selected.slice(0, 2) : [...DEFAULT_TODO_REMINDER_LEAD_DAYS];
}

export function toggleTodoReminderLeadDay(
  leadDays: readonly TodoReminderLeadDay[],
  day: TodoReminderLeadDay,
): TodoReminderLeadDay[] {
  const selected = initialTodoReminderLeadDays(leadDays);
  if (selected.includes(day)) {
    return selected.length === 1 ? selected : selected.filter((item) => item !== day);
  }
  return selected.length === 2
    ? selected
    : [...selected, day];
}

export function buildTodoReminderPayload(
  enabled: boolean,
  leadDays: readonly TodoReminderLeadDay[],
): TodoNotificationInput {
  return { enabled, lead_days: initialTodoReminderLeadDays(leadDays) };
}
