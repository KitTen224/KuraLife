<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class PaymentSchedule extends Model
{
    public const METHODS = ['convenience_store', 'bank_transfer', 'automatic_card', 'other'];

    protected $fillable = [
        'user_id', 'schedule_title', 'category_code', 'payment_method', 'start_month', 'end_month',
    ];

    protected function casts(): array
    {
        return [
            'start_month' => 'date:Y-m-d',
            'end_month' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_code', 'code');
    }

    public function paymentRecords(): HasMany
    {
        return $this->hasMany(PaymentRecord::class);
    }
}
