<?php

namespace App\Support;

use App\Models\TaskPlan;
use App\Models\Todo;

final class TaskPlanPresenter
{
    public static function detail(TaskPlan $plan): array
    {
        $todos = $plan->relationLoaded('todos') ? $plan->todos : $plan->todos()->get();
        $goal = $todos->firstWhere('role', 'goal');
        $subtasks = $todos->where('role', 'subtask')->values();
        $completed = $subtasks->where('status_code', 'completed')->count();

        return [
            'task_plan_id' => $plan->getKey(),
            'title' => $plan->title,
            'document_type_code' => $plan->document_type_code,
            'document_importance_code' => $plan->document_importance_code,
            'due_at' => $plan->due_at?->format('Y-m-d'),
            'status_code' => $plan->status_code,
            'progress' => [
                'completed' => $completed,
                'total' => $subtasks->count(),
            ],
            'goal' => $goal ? TodoPresenter::summary($goal) : null,
            'subtasks' => $subtasks->map(fn (Todo $todo): array => TodoPresenter::summary($todo))->all(),
            'created_at' => $plan->created_at?->toISOString(),
            'updated_at' => $plan->updated_at?->toISOString(),
        ];
    }
}
