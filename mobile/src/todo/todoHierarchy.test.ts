import type { TaskPlan, Todo } from '../api/contracts';
import { buildTodoListEntries } from './todoHierarchy';

const todo = (overrides: Partial<Todo> = {}): Todo => ({
  todo_id: 1,
  task_plan_id: null,
  parent_todo_id: null,
  role: 'standalone',
  sort_order: 0,
  source_page_no: null,
  title: 'Task',
  action: null,
  important_note: null,
  category_code: 'unknown',
  importance_code: 'medium',
  due_at: null,
  amount_minor: null,
  currency_code: null,
  status_code: 'open',
  completed_at: null,
  created_from: 'manual',
  created_at: '',
  updated_at: '',
  notification: { enabled: false, lead_days: [], time: '09:00', timezone: 'Asia/Tokyo' },
  ...overrides,
});

const plan = (overrides: Partial<TaskPlan> = {}): TaskPlan => ({
  task_plan_id: 10,
  title: 'Residence renewal',
  document_type_code: 'residence_card',
  document_importance_code: 'high',
  due_at: '2026-11-21',
  status_code: 'open',
  progress: { completed: 1, total: 2 },
  goal: todo({ todo_id: 10, task_plan_id: 10, role: 'goal', title: 'Renew residence card' }),
  subtasks: [todo({ todo_id: 11, task_plan_id: 10, parent_todo_id: 10, role: 'subtask' })],
  ...overrides,
});

describe('buildTodoListEntries', () => {
  it('keeps independent tasks separate and groups visible plan tasks in first-seen order', () => {
    const todos = [
      todo({ todo_id: 11, task_plan_id: 10, parent_todo_id: 10, role: 'subtask' }),
      todo({ todo_id: 2, title: 'Buy stamps' }),
      todo({ todo_id: 10, task_plan_id: 10, role: 'goal', title: 'Renew residence card' }),
    ];

    expect(buildTodoListEntries(todos, [plan()])).toEqual([
      { kind: 'task_plan', key: 'plan-10', taskPlanId: 10, plan: plan(), visibleTodoIds: [11, 10], fallbackTodos: [todos[0], todos[2]] },
      { kind: 'standalone', key: 'todo-2', todo: todos[1] },
    ]);
  });

  it('keeps plan tasks grouped when details are unavailable without inventing progress', () => {
    const task = todo({ todo_id: 11, task_plan_id: 10, role: 'subtask' });
    expect(buildTodoListEntries([task], [])).toEqual([
      { kind: 'task_plan', key: 'plan-10', taskPlanId: 10, plan: null, visibleTodoIds: [11], fallbackTodos: [task] },
    ]);
  });
});
