<?php

namespace App\Support;

use App\Models\Todo;

final class TodoPresenter
{
    public static function summary(Todo $todo): array
    {
        $todo->loadMissing('notificationRules');

        return [
            'todo_id' => $todo->getKey(),
            'task_plan_id' => $todo->task_plan_id,
            'parent_todo_id' => $todo->parent_todo_id,
            'role' => $todo->role,
            'sort_order' => $todo->sort_order,
            'source_page_no' => $todo->source_page_no,
            'title' => $todo->title,
            'action' => $todo->action,
            'important_note' => $todo->important_note,
            'category_code' => $todo->category_code,
            'importance_code' => $todo->importance_code,
            'due_at' => $todo->due_at?->format('Y-m-d'),
            'amount_minor' => $todo->amount_minor,
            'currency_code' => $todo->currency_code,
            'status_code' => $todo->status_code,
            'completed_at' => $todo->completed_at?->toISOString(),
            'created_from' => $todo->created_from,
            'created_at' => $todo->created_at?->toISOString(),
            'updated_at' => $todo->updated_at?->toISOString(),
            'notification' => TodoNotificationPreferenceService::summary($todo),
        ];
    }

    public static function detail(Todo $todo): array
    {
        $todo->loadMissing('paymentRecords:id,todo_id');

        return [
            ...self::summary($todo),
            'payment_record_ids' => $todo->paymentRecords->pluck('id')->values()->all(),
        ];
    }
}
