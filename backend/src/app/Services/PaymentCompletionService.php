<?php

namespace App\Services;

use App\Models\PaymentRecord;
use App\Models\Todo;
use App\Support\NotificationDeliveryService;
use Carbon\CarbonImmutable;

final class PaymentCompletionService
{
    public function __construct(private readonly NotificationDeliveryService $deliveries)
    {
    }

    public function completeTodo(Todo $todo, int $userId): void
    {
        $completedAt = now('Asia/Tokyo');

        if ($todo->status_code !== 'completed') {
            $todo->update([
                'status_code' => 'completed',
                'completed_at' => $completedAt,
            ]);
            $todo->events()->create([
                'user_id' => $userId,
                'event_type' => 'completed',
                'event_at' => $completedAt,
            ]);
        }

        PaymentRecord::query()
            ->where('user_id', $userId)
            ->where('todo_id', $todo->getKey())
            ->where('payment_state', '!=', 'paid_by_user')
            ->update([
                'payment_state' => 'paid_by_user',
                'paid_at' => CarbonImmutable::instance($completedAt)->toDateString(),
            ]);
    }

    public function markPaymentPaid(PaymentRecord $payment, int $userId): void
    {
        $paidAt = $payment->paid_at?->format('Y-m-d') ?? CarbonImmutable::now('Asia/Tokyo')->toDateString();
        if ($payment->payment_state !== 'paid_by_user' || $payment->paid_at === null) {
            $payment->update([
                'payment_state' => 'paid_by_user',
                'paid_at' => $paidAt,
            ]);
        }

        if ($payment->todo_id === null) {
            return;
        }

        $todo = Todo::query()
            ->where('user_id', $userId)
            ->whereKey($payment->todo_id)
            ->first();
        if ($todo === null || $todo->status_code === 'completed') {
            return;
        }

        $completedAt = now('Asia/Tokyo');
        $todo->update([
            'status_code' => 'completed',
            'completed_at' => $completedAt,
        ]);
        $this->deliveries->cancelForTodo((int) $todo->getKey());
        $todo->events()->create([
            'user_id' => $userId,
            'event_type' => 'completed',
            'event_at' => $completedAt,
        ]);
    }
}
