import type { Todo } from '../api/contracts';
import { selectDashboardTodoPreview } from './todoPreview';

function todo(todoId: number): Todo {
  return {
    todo_id: todoId,
    task_plan_id: null,
    parent_todo_id: null,
    role: 'standalone',
    sort_order: todoId,
    source_page_no: null,
    title: `Task ${todoId}`,
    action: null,
    important_note: null,
    category_code: 'unknown',
    importance_code: 'unknown',
    due_at: null,
    amount_minor: null,
    currency_code: null,
    status_code: 'open',
    completed_at: null,
    created_from: 'user',
    created_at: '2026-11-20T00:00:00Z',
    updated_at: '2026-11-20T00:00:00Z',
    notification: { enabled: false, lead_days: [3, 1], time: '09:00', timezone: 'Asia/Tokyo' },
  };
}

describe('selectDashboardTodoPreview', () => {
  it('keeps API order and shows up to five overdue then upcoming items', () => {
    const result = selectDashboardTodoPreview([todo(1), todo(2)], [todo(3), todo(4), todo(5), todo(6)]);

    expect(result.map(({ todo_id }) => todo_id)).toEqual([1, 2, 3, 4, 5]);
  });

  it('returns all available items when fewer than five exist', () => {
    expect(selectDashboardTodoPreview([todo(1)], [todo(2)]).map(({ todo_id }) => todo_id)).toEqual([1, 2]);
    expect(selectDashboardTodoPreview([], [])).toEqual([]);
  });
});
