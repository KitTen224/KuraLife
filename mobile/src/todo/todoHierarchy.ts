import type { TaskPlan, Todo } from '../api/contracts';

export type TodoListEntry =
  | { kind: 'standalone'; key: string; todo: Todo }
  | {
      kind: 'task_plan';
      key: string;
      taskPlanId: number;
      plan: TaskPlan | null;
      visibleTodoIds: number[];
      fallbackTodos: Todo[];
    };

/** Groups the filtered ToDos while keeping full-plan progress available to the UI. */
export function buildTodoListEntries(todos: Todo[], plans: TaskPlan[]): TodoListEntry[] {
  const plansById = new Map(plans.map((plan) => [plan.task_plan_id, plan]));
  const grouped = new Map<number, Todo[]>();
  const entries: Array<{ order: number; entry: TodoListEntry }> = [];

  todos.forEach((todo, order) => {
    if (todo.task_plan_id === null) {
      entries.push({ order, entry: { kind: 'standalone', key: `todo-${todo.todo_id}`, todo } });
      return;
    }

    const group = grouped.get(todo.task_plan_id);
    if (group) group.push(todo);
    else {
      grouped.set(todo.task_plan_id, [todo]);
      entries.push({
        order,
        entry: {
          kind: 'task_plan',
          key: `plan-${todo.task_plan_id}`,
          taskPlanId: todo.task_plan_id,
          plan: plansById.get(todo.task_plan_id) ?? null,
          visibleTodoIds: [],
          fallbackTodos: [],
        },
      });
    }
  });

  for (const [taskPlanId, matchingTodos] of grouped) {
    const entry = entries.find(({ entry: candidate }) => candidate.kind === 'task_plan' && candidate.taskPlanId === taskPlanId)?.entry;
    if (entry?.kind !== 'task_plan') continue;
    entry.visibleTodoIds = matchingTodos.map((todo) => todo.todo_id);
    entry.fallbackTodos = matchingTodos;
  }

  return entries.sort((a, b) => a.order - b.order).map(({ entry }) => entry);
}
