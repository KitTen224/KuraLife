<?php

namespace App\Support;

use App\Models\NotificationDelivery;
use App\Models\Todo;
use App\Models\UserDevice;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;

final class NotificationDeliveryService
{
    public const TIMEZONE = 'Asia/Tokyo';
    public const SCHEDULE_TIME = '09:00:00';

    public function generateForDate(CarbonImmutable|string $jstDate): int
    {
        $date = $jstDate instanceof CarbonImmutable
            ? $jstDate->setTimezone(self::TIMEZONE)->toDateString()
            : CarbonImmutable::parse($jstDate, self::TIMEZONE)->toDateString();
        $scheduledAt = CarbonImmutable::parse($date.' '.self::SCHEDULE_TIME, self::TIMEZONE)->utc();
        $created = 0;

        Todo::query()
            ->where('status_code', 'open')
            ->whereNotNull('due_at')
            ->with(['notificationRules', 'user.notificationSetting', 'user.devices'])
            ->orderBy('id')
            ->chunkById(100, function ($todos) use ($date, $scheduledAt, &$created): void {
                foreach ($todos as $todo) {
                    $setting = $todo->user->notificationSetting;
                    if ($setting !== null && !$setting->app_notification_enabled) {
                        continue;
                    }

                    $devices = $todo->user->devices->filter(fn (UserDevice $device): bool =>
                        $device->revoked_at === null
                        && in_array($device->os_permission_status, ['granted', 'provisional'], true)
                        && $device->push_token_hash !== null
                        && $device->push_token_encrypted !== null
                    );

                    foreach ($todo->notificationRules->where('enabled', true) as $rule) {
                        $due = CarbonImmutable::parse($todo->due_at->toDateString(), self::TIMEZONE);
                        if ($due->subDays((int) $rule->lead_days)->toDateString() !== $date) {
                            continue;
                        }

                        foreach ($devices as $device) {
                            $created += NotificationDelivery::query()->insertOrIgnore([
                                'id' => (string) Str::uuid(),
                                'user_id' => $todo->user_id,
                                'todo_id' => $todo->getKey(),
                                'rule_id' => $rule->getKey(),
                                'scheduled_at' => $scheduledAt,
                                'device_id' => $device->getKey(),
                                'status' => 'queued',
                                'attempt_count' => 0,
                                'created_at' => now(),
                                'updated_at' => now(),
                            ]);
                        }
                    }
                }
            });

        return $created;
    }

    public function cancelForTodo(int $todoId): int
    {
        return $this->cancel(NotificationDelivery::query()->where('todo_id', $todoId));
    }

    public function cancelForUser(int $userId): int
    {
        return $this->cancel(NotificationDelivery::query()->where('user_id', $userId));
    }

    public function cancelForDevice(int $deviceId): int
    {
        return $this->cancel(NotificationDelivery::query()->where('device_id', $deviceId));
    }

    private function cancel($query): int
    {
        return $query->whereIn('status', ['queued', 'retry_wait'])->update([
            'status' => 'cancelled',
            'next_attempt_at' => null,
            'updated_at' => now(),
        ]);
    }
}
