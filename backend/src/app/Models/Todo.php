<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Todo extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'task_plan_id', 'parent_todo_id', 'role', 'sort_order', 'source_page_no',
        'title', 'action', 'important_note', 'category_code', 'importance_code', 'due_at',
        'amount_minor', 'currency_code', 'status_code', 'completed_at', 'created_from',
    ];

    protected function casts(): array
    {
        return [
            'due_at' => 'date:Y-m-d',
            'completed_at' => 'datetime',
            'amount_minor' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function taskPlan(): BelongsTo
    {
        return $this->belongsTo(TaskPlan::class);
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_todo_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_todo_id')->orderBy('sort_order')->orderBy('id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_code', 'code');
    }

    public function importance(): BelongsTo
    {
        return $this->belongsTo(ImportanceLevel::class, 'importance_code', 'code');
    }

    public function paymentRecords(): HasMany
    {
        return $this->hasMany(PaymentRecord::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(TodoEvent::class);
    }

    public function notificationRules(): HasMany
    {
        return $this->hasMany(TodoNotificationRule::class)->orderByDesc('lead_days');
    }

    public function notificationDeliveries(): HasMany
    {
        return $this->hasMany(NotificationDelivery::class);
    }
}
