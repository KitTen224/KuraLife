<?php

namespace App\Support;

use App\Models\Todo;

final class TodoPresenter
{
    public static function summary(Todo $todo): array
    {
        return [
            'todo_id' => $todo->getKey(),
            'title' => $todo->title,
            'action' => $todo->action,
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
