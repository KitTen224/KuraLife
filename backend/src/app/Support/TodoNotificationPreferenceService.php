<?php

namespace App\Support;

use App\Models\Todo;
use Illuminate\Support\Arr;

final class TodoNotificationPreferenceService
{
    public const DEFAULT_LEAD_DAYS = [3, 1];

    public static function sync(Todo $todo, ?array $notification): void
    {
        if ($notification === null) {
            return;
        }

        if (($notification['enabled'] ?? false) !== true) {
            $todo->notificationRules()->update(['enabled' => false]);
            return;
        }

        $leadDays = array_map('intval', array_values(array_unique(Arr::wrap($notification['lead_days'] ?? self::DEFAULT_LEAD_DAYS))));
        $todo->notificationRules()->update(['enabled' => false]);
        foreach ($leadDays as $leadDay) {
            $todo->notificationRules()->updateOrCreate(
                ['lead_days' => $leadDay],
                ['enabled' => true],
            );
        }
    }

    public static function summary(Todo $todo): array
    {
        $rules = $todo->relationLoaded('notificationRules')
            ? $todo->notificationRules->where('enabled', true)
            : $todo->notificationRules()->where('enabled', true)->get();

        $leadDays = $rules->pluck('lead_days')->map(fn ($value): int => (int) $value)->sortDesc()->values()->all();

        return [
            'enabled' => $leadDays !== [],
            'lead_days' => $leadDays !== [] ? $leadDays : self::DEFAULT_LEAD_DAYS,
            'time' => '09:00',
            'timezone' => 'Asia/Tokyo',
        ];
    }
}
