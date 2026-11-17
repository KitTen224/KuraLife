<?php

namespace App\Support;

use App\Models\PaymentRecord;

final class PaymentPresenter
{
    public static function summary(PaymentRecord $payment): array
    {
        return [
            'payment_record_id' => $payment->getKey(),
            'todo_id' => $payment->todo_id,
            'payment_schedule_id' => $payment->payment_schedule_id,
            'record_title' => $payment->record_title,
            'category_code' => $payment->category_code,
            'billing_month' => $payment->billing_month?->format('Y-m'),
            'issued_at' => $payment->issued_at?->format('Y-m-d'),
            'due_at' => $payment->due_at?->format('Y-m-d'),
            'paid_at' => $payment->paid_at?->format('Y-m-d'),
            'payment_state' => $payment->payment_state,
            'amount_minor' => $payment->amount_minor,
            'currency_code' => $payment->currency_code,
            'created_at' => $payment->created_at?->toISOString(),
            'updated_at' => $payment->updated_at?->toISOString(),
        ];
    }
}
