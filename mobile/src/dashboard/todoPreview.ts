import type { Todo } from '../api/contracts';

/** Keeps the Dashboard API's overdue-then-upcoming ordering and five-row limit. */
export function selectDashboardTodoPreview(overdue: Todo[], upcoming: Todo[]): Todo[] {
  return [...overdue, ...upcoming].slice(0, 5);
}
