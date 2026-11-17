<?php

namespace App\Support;

use App\Models\PaymentSchedule;

final class PaymentSchedulePresenter
{
    public static function summary(PaymentSchedule $schedule): array
    {
        return [
            'payment_schedule_id' => $schedule->getKey(),
            'schedule_title' => $schedule->schedule_title,
            'category_code' => $schedule->category_code,
            'payment_method' => $schedule->payment_method,
            'start_month' => $schedule->start_month?->format('Y-m'),
            'end_month' => $schedule->end_month?->format('Y-m'),
            'payment_records' => $schedule->paymentRecords
                ->sortBy(fn ($payment): array => [$payment->billing_month?->format('Y-m') ?? '9999-99', $payment->getKey()])
                ->map(fn ($payment): array => PaymentPresenter::summary($payment))
                ->values()
                ->all(),
            'created_at' => $schedule->created_at?->toISOString(),
            'updated_at' => $schedule->updated_at?->toISOString(),
        ];
    }
}
