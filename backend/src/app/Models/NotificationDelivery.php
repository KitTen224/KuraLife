<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

final class NotificationDelivery extends Model
{
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'user_id', 'todo_id', 'rule_id', 'device_id', 'scheduled_at', 'sent_at',
        'status', 'provider_message_id', 'error_code', 'attempt_count', 'next_attempt_at',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $delivery): void {
            if (!is_string($delivery->getKey()) || $delivery->getKey() === '') {
                $delivery->setAttribute($delivery->getKeyName(), (string) Str::uuid());
            }
        });
    }

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'sent_at' => 'datetime',
            'next_attempt_at' => 'datetime',
            'attempt_count' => 'integer',
        ];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }

    public function todo(): BelongsTo { return $this->belongsTo(Todo::class); }

    public function rule(): BelongsTo { return $this->belongsTo(TodoNotificationRule::class, 'rule_id'); }

    public function device(): BelongsTo { return $this->belongsTo(UserDevice::class, 'device_id'); }
}
