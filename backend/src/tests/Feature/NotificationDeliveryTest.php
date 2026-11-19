<?php

namespace Tests\Feature;

use App\Models\NotificationDelivery;
use App\Models\NotificationSetting;
use App\Models\PaymentRecord;
use App\Models\Todo;
use App\Models\TodoNotificationRule;
use App\Models\User;
use App\Models\UserDevice;
use App\Services\PaymentCompletionService;
use App\Support\NotificationDeliveryService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

final class NotificationDeliveryTest extends TestCase
{
    use RefreshDatabase;

    public function test_generation_is_jst_date_exact_device_eligible_and_idempotent(): void
    {
        CarbonImmutable::setTestNow(CarbonImmutable::parse('2026-12-17 09:00:00', 'Asia/Tokyo'));
        $user = User::factory()->create();
        NotificationSetting::create(['user_id' => $user->getKey(), 'app_notification_enabled' => true]);
        $todo = $this->todo($user, '2026-12-20');
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        $device = UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'installation'),
            'platform' => 'android', 'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'token-hash',
            'os_permission_status' => 'granted', 'last_seen_at' => now(),
        ]);

        $service = app(NotificationDeliveryService::class);
        self::assertSame(1, $service->generateForDate('2026-12-17'));
        self::assertSame(0, $service->generateForDate('2026-12-17'));
        $delivery = NotificationDelivery::query()->sole();
        self::assertSame('queued', $delivery->status);
        self::assertSame($device->getKey(), $delivery->device_id);
        self::assertSame('2026-12-17 00:00:00', $delivery->scheduled_at->utc()->format('Y-m-d H:i:s'));
        self::assertSame($rule->getKey(), $delivery->rule_id);
    }

    public function test_generation_excludes_off_ineligible_and_other_owner_devices(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        NotificationSetting::create(['user_id' => $user->getKey(), 'app_notification_enabled' => true]);
        $todo = $this->todo($user, '2026-12-20');
        TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'denied'), 'platform' => 'ios',
            'os_permission_status' => 'denied', 'revoked_at' => now(),
        ]);
        UserDevice::create([
            'user_id' => $other->getKey(), 'device_key_hash' => hash('sha256', 'other'), 'platform' => 'ios',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'other-token', 'os_permission_status' => 'granted',
        ]);

        self::assertSame(0, app(NotificationDeliveryService::class)->generateForDate('2026-12-17'));
        self::assertDatabaseCount('notification_deliveries', 0);
    }

    public function test_generation_skips_app_disabled_users_and_does_not_catch_up(): void
    {
        $user = User::factory()->create();
        NotificationSetting::create(['user_id' => $user->getKey(), 'app_notification_enabled' => false]);
        $todo = $this->todo($user, '2026-12-20');
        TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'app-off'), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'app-off-token', 'os_permission_status' => 'granted',
        ]);

        $service = app(NotificationDeliveryService::class);
        self::assertSame(0, $service->generateForDate('2026-12-17'));
        NotificationSetting::query()->whereKey($user->getKey())->update(['app_notification_enabled' => true]);
        self::assertSame(0, $service->generateForDate('2026-12-18'));
        self::assertSame(1, $service->generateForDate('2026-12-17'));
    }

    public function test_cancellation_only_changes_queued_and_retry_wait_rows(): void
    {
        $user = User::factory()->create();
        $todo = $this->todo($user, '2026-12-20');
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        $device = UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'cancel'), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'cancel-token', 'os_permission_status' => 'granted',
        ]);
        foreach (['queued', 'retry_wait', 'accepted'] as $index => $status) {
            NotificationDelivery::create([
                'id' => (string) Str::uuid(), 'user_id' => $user->getKey(), 'todo_id' => $todo->getKey(),
                'rule_id' => $rule->getKey(), 'device_id' => $device->getKey(),
                'scheduled_at' => CarbonImmutable::parse('2026-12-17 00:00:00', 'UTC')->addDays($index), 'status' => $status,
            ]);
        }

        self::assertSame(2, app(NotificationDeliveryService::class)->cancelForTodo((int) $todo->getKey()));
        self::assertSame(['cancelled', 'cancelled', 'accepted'], NotificationDelivery::query()->orderBy('created_at')->pluck('status')->all());
    }

    public function test_payment_completion_cancels_queued_deliveries(): void
    {
        $user = User::factory()->create();
        $todo = $this->todo($user, '2026-12-20');
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        $device = UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'payment-complete'), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'payment-token', 'os_permission_status' => 'granted',
        ]);
        NotificationDelivery::create([
            'id' => (string) Str::uuid(), 'user_id' => $user->getKey(), 'todo_id' => $todo->getKey(), 'rule_id' => $rule->getKey(),
            'device_id' => $device->getKey(), 'scheduled_at' => '2026-12-17 00:00:00', 'status' => 'retry_wait',
        ]);
        $payment = PaymentRecord::create([
            'user_id' => $user->getKey(), 'todo_id' => $todo->getKey(), 'record_title' => 'Payment', 'payment_state' => 'unpaid',
        ]);

        app(PaymentCompletionService::class)->markPaymentPaid($payment, (int) $user->getKey());

        self::assertSame('completed', $todo->fresh()->status_code);
        self::assertDatabaseHas('notification_deliveries', ['todo_id' => $todo->getKey(), 'status' => 'cancelled']);
    }

    public function test_generate_command_only_queues_and_never_calls_provider(): void
    {
        Http::fake();
        $user = User::factory()->create();
        NotificationSetting::create(['user_id' => $user->getKey(), 'app_notification_enabled' => true]);
        $todo = $this->todo($user, '2026-12-20');
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        $device = UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'command'), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'command-token', 'os_permission_status' => 'granted',
        ]);

        $this->artisan('notifications:generate', ['date' => '2026-12-17'])->assertExitCode(0);

        self::assertDatabaseHas('notification_deliveries', [
            'todo_id' => $todo->getKey(), 'rule_id' => $rule->getKey(), 'device_id' => $device->getKey(), 'status' => 'queued',
        ]);
        Http::assertNothingSent();
    }

    private function todo(User $user, string $dueAt): Todo
    {
        return $user->todos()->create([
            'title' => 'Notification task', 'category_code' => 'unknown', 'importance_code' => 'unknown',
            'due_at' => $dueAt, 'status_code' => 'open', 'created_from' => 'manual',
        ]);
    }
}
