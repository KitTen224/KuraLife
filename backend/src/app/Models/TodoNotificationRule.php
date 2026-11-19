<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class TodoNotificationRule extends Model
{
    use HasFactory;

    protected $fillable = ['todo_id', 'lead_days', 'enabled'];

    protected function casts(): array
    {
        return ['lead_days' => 'integer', 'enabled' => 'boolean'];
    }

    public function todo(): BelongsTo
    {
        return $this->belongsTo(Todo::class);
    }
}
