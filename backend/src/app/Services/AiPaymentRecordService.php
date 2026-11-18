<?php

namespace App\Services;

use App\Models\PaymentRecord;
use App\Models\Todo;

final class AiPaymentRecordService
{
    public function createForTodo(Todo $todo, array $data): ?PaymentRecord
    {
        if (($data['payment_detected'] ?? false) !== true) {
            return null;
        }

        $billingMonth = $data['billing_month'] ?? null;
        if (is_string($billingMonth) && preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $billingMonth) === 1) {
            $billingMonth .= '-01';
        }

        return PaymentRecord::query()->create([
            'user_id' => $todo->user_id,
            'todo_id' => $todo->getKey(),
            'payment_schedule_id' => null,
            'record_title' => $todo->title,
            'category_code' => $todo->category_code,
            'billing_month' => $billingMonth,
            'issued_at' => null,
            'due_at' => $todo->due_at,
            'paid_at' => null,
            'payment_state' => 'unpaid',
            'amount_minor' => $todo->amount_minor,
            'currency_code' => $todo->currency_code,
        ]);
    }
}
