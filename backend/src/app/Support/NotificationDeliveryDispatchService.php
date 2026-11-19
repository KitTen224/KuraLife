<?php

namespace App\Support;

use App\Models\NotificationDelivery;
use App\Models\UserDevice;
use App\Notifications\NotificationProvider;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

final class NotificationDeliveryDispatchService
{
    private const TIMEZONE = NotificationDeliveryService::TIMEZONE;
    private const MAX_ATTEMPTS = 3;
    private const DEFAULT_RETRY_AFTER = 60;

    public function __construct(private readonly NotificationProvider $provider) {}

    public function dispatchDue(int $limit = 100, ?CarbonImmutable $now = null): int
    {
        $now = ($now ?? CarbonImmutable::now('UTC'))->utc();
        $this->markSendingUnknown();
        $processed = 0;

        while ($processed < $limit) {
            $delivery = $this->claimNext($now);
            if ($delivery === null) {
                break;
            }

            $this->dispatchClaimed($delivery, $now);
            $processed++;
        }

        return $processed;
    }

    public function dispatchOne(string $deliveryId, ?CarbonImmutable $now = null): bool
    {
        $now = ($now ?? CarbonImmutable::now('UTC'))->utc();
        $delivery = $this->claimNext($now, $deliveryId);
        if ($delivery === null) {
            return false;
        }

        $this->dispatchClaimed($delivery, $now);
        return true;
    }

    private function claimNext(CarbonImmutable $now, ?string $deliveryId = null): ?NotificationDelivery
    {
        $today = $now->setTimezone(self::TIMEZONE)->toDateString();
        $dayStart = CarbonImmutable::parse($today.' 00:00:00', self::TIMEZONE)->utc();
        $nextDay = $dayStart->addDay();

        return DB::transaction(function () use ($now, $dayStart, $nextDay, $deliveryId): ?NotificationDelivery {
            $query = NotificationDelivery::query()
                ->whereIn('status', ['queued', 'retry_wait'])
                ->where(function ($query) use ($now): void {
                    $query->where(function ($query) use ($now): void {
                        $query->where('status', 'queued')
                            ->whereNull('next_attempt_at')
                            ->where('scheduled_at', '<=', $now);
                    })->orWhere(function ($query) use ($now): void {
                        $query->where('status', 'retry_wait')
                            ->where('next_attempt_at', '<=', $now)
                            ->where('scheduled_at', '<=', $now);
                    });
                })
                ->where('scheduled_at', '>=', $dayStart)
                ->where('scheduled_at', '<', $nextDay)
                ->orderBy('scheduled_at')->orderBy('id')
                ->lockForUpdate();
            if ($deliveryId !== null) {
                $query->whereKey($deliveryId);
            }

            $delivery = $query->first();
            if ($delivery === null) {
                return null;
            }

            $delivery->update([
                'status' => 'sending',
                'attempt_count' => $delivery->attempt_count + 1,
                'error_code' => null,
            ]);

            return $delivery->fresh(['todo', 'rule', 'device', 'user.notificationSetting']);
        });
    }

    private function dispatchClaimed(NotificationDelivery $delivery, CarbonImmutable $now): void
    {
        if (!$this->eligible($delivery, $now)) {
            $this->finish($delivery, ['status' => 'cancelled', 'next_attempt_at' => null, 'error_code' => 'ineligible']);
            return;
        }

        $device = $delivery->device;
        $token = Crypt::decryptString((string) $device->push_token_encrypted);
        $dueDate = $delivery->todo->due_at->format('Y-m-d');
        $payload = [
            'title' => $delivery->todo->title,
            'body' => 'ToDo「'.$delivery->todo->title.'」の期限は'.$dueDate.'です。',
            'data' => ['todo_id' => (int) $delivery->todo->getKey()],
        ];
        $result = $this->provider->send($delivery, $payload, $token);

        match ($result->outcome) {
            'accepted' => $this->finish($delivery, [
                'status' => 'accepted', 'sent_at' => $now, 'provider_message_id' => $result->messageId,
                'next_attempt_at' => null,
            ]),
            'invalid_token' => $this->invalidateToken($delivery),
            'temporary_error' => $this->temporaryFailure($delivery, $result->errorCode ?? 'temporary_error', $result->retryAfterSeconds, $now),
            'permanent_error' => $this->finish($delivery, ['status' => 'failed', 'error_code' => $result->errorCode ?? 'permanent_error', 'next_attempt_at' => null]),
            'unknown' => $this->finish($delivery, ['status' => 'unknown', 'error_code' => $result->errorCode ?? 'provider_timeout', 'next_attempt_at' => null]),
            default => $this->finish($delivery, ['status' => 'failed', 'error_code' => 'provider_invalid_outcome', 'next_attempt_at' => null]),
        };
    }

    private function eligible(NotificationDelivery $delivery, CarbonImmutable $now): bool
    {
        $todo = $delivery->todo;
        $device = $delivery->device;
        $setting = $delivery->user->notificationSetting;
        $scheduledDate = $delivery->scheduled_at->setTimezone(self::TIMEZONE)->toDateString();
        $expectedDate = $todo?->due_at !== null && $delivery->rule !== null
            ? CarbonImmutable::parse($todo->due_at->toDateString(), self::TIMEZONE)
                ->subDays((int) $delivery->rule->lead_days)
                ->toDateString()
            : null;

        return $todo !== null && $todo->status_code === 'open' && $todo->due_at !== null
            && (int) $todo->user_id === (int) $delivery->user_id
            && $delivery->rule !== null && (int) $delivery->rule->todo_id === (int) $todo->getKey()
            && $delivery->rule?->enabled === true
            && ($setting === null || $setting->app_notification_enabled)
            && $device !== null && (int) $device->user_id === (int) $delivery->user_id && $device->revoked_at === null
            && in_array($device->os_permission_status, ['granted', 'provisional'], true)
            && $device->push_token_encrypted !== null
            && $device->push_token_hash !== null
            && $now->setTimezone(self::TIMEZONE)->toDateString() === $scheduledDate
            && $expectedDate === $scheduledDate;
    }

    private function temporaryFailure(NotificationDelivery $delivery, string $errorCode, ?int $retryAfter, CarbonImmutable $now): void
    {
        $retryAt = $now->addSeconds($retryAfter ?? self::DEFAULT_RETRY_AFTER * (2 ** max(0, $delivery->attempt_count - 1)));
        $sameDate = $retryAt->setTimezone(self::TIMEZONE)->toDateString() === $delivery->scheduled_at->setTimezone(self::TIMEZONE)->toDateString();
        $this->finish($delivery, [
            'status' => $sameDate && $delivery->attempt_count < self::MAX_ATTEMPTS ? 'retry_wait' : 'failed',
            'error_code' => $sameDate && $delivery->attempt_count < self::MAX_ATTEMPTS ? $errorCode : 'retry_window_closed',
            'next_attempt_at' => $sameDate && $delivery->attempt_count < self::MAX_ATTEMPTS ? $retryAt : null,
        ]);
    }

    private function invalidateToken(NotificationDelivery $delivery): void
    {
        DB::transaction(function () use ($delivery): void {
            UserDevice::query()->whereKey($delivery->device_id)->update([
                'revoked_at' => now(), 'push_token_encrypted' => null, 'push_token_hash' => null,
            ]);
            NotificationDelivery::query()
                ->where('device_id', $delivery->device_id)
                ->whereIn('status', ['queued', 'retry_wait'])
                ->update(['status' => 'cancelled', 'next_attempt_at' => null, 'error_code' => 'invalid_token', 'updated_at' => now()]);
            $this->finish($delivery, ['status' => 'failed', 'error_code' => 'invalid_token', 'next_attempt_at' => null]);
        });
    }

    private function finish(NotificationDelivery $delivery, array $attributes): void
    {
        NotificationDelivery::query()->whereKey($delivery->getKey())->where('status', 'sending')->update($attributes + ['updated_at' => now()]);
    }

    private function markSendingUnknown(): void
    {
        NotificationDelivery::query()->where('status', 'sending')
            ->update(['status' => 'unknown', 'error_code' => 'worker_interrupted', 'next_attempt_at' => null, 'updated_at' => now()]);
    }
}
