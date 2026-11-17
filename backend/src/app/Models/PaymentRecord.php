<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class PaymentRecord extends Model
{
    protected $fillable = [
        'user_id', 'todo_id', 'payment_schedule_id', 'record_title', 'category_code', 'billing_month',
        'issued_at', 'due_at', 'paid_at', 'payment_state', 'amount_minor', 'currency_code',
    ];

    protected function casts(): array
    {
        return [
            'billing_month' => 'date:Y-m-d',
            'issued_at' => 'date:Y-m-d',
            'due_at' => 'date:Y-m-d',
            'paid_at' => 'date:Y-m-d',
            'amount_minor' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function todo(): BelongsTo
    {
        return $this->belongsTo(Todo::class);
    }

    public function paymentSchedule(): BelongsTo
    {
        return $this->belongsTo(PaymentSchedule::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_code', 'code');
    }
}
