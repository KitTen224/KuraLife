<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Model;

final class UserDevice extends Model
{
    protected $fillable = [
        'user_id', 'device_key_hash', 'platform', 'push_token_encrypted',
        'push_token_hash', 'os_permission_status', 'token_updated_at',
        'last_seen_at', 'revoked_at',
    ];

    protected function casts(): array
    {
        return [
            'token_updated_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function notificationDeliveries(): HasMany
    {
        return $this->hasMany(NotificationDelivery::class, 'device_id');
    }
}
