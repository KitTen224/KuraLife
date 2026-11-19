<?php

namespace Tests\Feature;

use App\Models\NotificationDelivery;
use App\Models\Todo;
use App\Models\TodoNotificationRule;
use App\Models\User;
use App\Models\UserDevice;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

final class NotificationSettingsDeviceTest extends TestCase
{
    use RefreshDatabase;

    public function test_notification_settings_default_and_owner_switch(): void
    {
        $token = $this->register('notification-settings-owner@example.com');

        $this->withToken($token)->getJson('/api/v1/me/notification-settings')
            ->assertOk()->assertJsonPath('data.notification_settings.app_notification_enabled', true)
            ->assertJsonPath('data.notification_settings.lead_days', [3, 1])
            ->assertJsonPath('data.notification_settings.timezone', 'Asia/Tokyo');

        $this->withToken($token)->patchJson('/api/v1/me/notification-settings', ['app_notification_enabled' => false])
            ->assertOk()->assertJsonPath('data.notification_settings.app_notification_enabled', false);
    }

    public function test_device_registration_upserts_and_keeps_secrets_out_of_response(): void
    {
        $token = $this->register('device-owner@example.com');
        $response = $this->withToken($token)->postJson('/api/v1/me/devices', [
            'installation_key' => 'installation-key-123456', 'platform' => 'android',
            'os_permission_status' => 'granted', 'push_token' => 'secret-push-token',
        ])->assertCreated();

        self::assertStringNotContainsString('secret-push-token', $response->getContent());
        self::assertSame(1, UserDevice::query()->count());
        self::assertNotSame('secret-push-token', (string) UserDevice::query()->value('push_token_encrypted'));
        self::assertNotSame(hash('sha256', 'secret-push-token'), (string) UserDevice::query()->value('push_token_hash'));
    }

    public function test_same_token_revokes_old_owner_and_delete_is_owner_scoped(): void
    {
        $first = $this->register('device-first@example.com');
        $second = $this->register('device-second@example.com');
        $payload = ['installation_key' => 'installation-key-123456', 'platform' => 'ios', 'os_permission_status' => 'granted', 'push_token' => 'shared-token'];

        $firstDevice = $this->withToken($first)->postJson('/api/v1/me/devices', $payload)->assertCreated()->json('data.device.device_id');
        $this->withToken($second)->postJson('/api/v1/me/devices', $payload)->assertCreated();
        self::assertNotNull(UserDevice::query()->find($firstDevice)->revoked_at);

        $this->withToken($first)->deleteJson('/api/v1/me/devices/'.$firstDevice)->assertNoContent();
        $this->withToken($second)->deleteJson('/api/v1/me/devices/'.$firstDevice)->assertNotFound();
    }

    public function test_app_notification_off_cancels_stale_rows_but_not_accepted(): void
    {
        $email = 'notification-settings-cancel@example.com';
        $token = $this->register($email);
        $user = User::query()->where('email', $email)->firstOrFail();
        $todo = $this->todo($user);
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        $device = $this->device($user, 'settings-cancel');
        foreach (['queued', 'accepted'] as $index => $status) {
            NotificationDelivery::create([
                'id' => (string) Str::uuid(), 'user_id' => $user->getKey(), 'todo_id' => $todo->getKey(),
                'rule_id' => $rule->getKey(), 'device_id' => $device->getKey(), 'scheduled_at' => CarbonImmutable::parse('2026-12-17 00:00:00', 'UTC')->addDays($index),
                'status' => $status,
            ]);
        }

        $this->withToken($token)->patchJson('/api/v1/me/notification-settings', [
            'app_notification_enabled' => false,
        ])->assertOk();

        self::assertSame(['cancelled', 'accepted'], NotificationDelivery::query()->orderBy('created_at')->pluck('status')->all());
    }

    public function test_device_revoke_cancels_queued_rows(): void
    {
        $email = 'notification-device-revoke@example.com';
        $token = $this->register($email);
        $user = User::query()->where('email', $email)->firstOrFail();
        $deviceId = $this->withToken($token)->postJson('/api/v1/me/devices', [
            'installation_key' => 'revoke-installation-key', 'platform' => 'android',
            'os_permission_status' => 'granted', 'push_token' => 'revoke-push-token',
        ])->assertCreated()->json('data.device.device_id');
        $todo = $this->todo($user);
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        NotificationDelivery::create([
            'id' => (string) Str::uuid(), 'user_id' => $user->getKey(), 'todo_id' => $todo->getKey(),
            'rule_id' => $rule->getKey(), 'device_id' => $deviceId, 'scheduled_at' => '2026-12-17 00:00:00', 'status' => 'queued',
        ]);

        $this->withToken($token)->deleteJson('/api/v1/me/devices/'.$deviceId)->assertNoContent();

        self::assertDatabaseHas('notification_deliveries', ['device_id' => $deviceId, 'status' => 'cancelled']);
    }

    public function test_permission_and_token_validation(): void
    {
        $token = $this->register('device-validation@example.com');
        $this->withToken($token)->postJson('/api/v1/me/devices', [
            'installation_key' => 'installation-key-123456', 'platform' => 'android', 'os_permission_status' => 'granted',
        ])->assertStatus(422)->assertJsonPath('error.code', 'VALIDATION_ERROR');
    }

    public function test_denied_device_permission_cancels_queued_rows(): void
    {
        $email = 'notification-device-denied@example.com';
        $token = $this->register($email);
        $user = User::query()->where('email', $email)->firstOrFail();
        $device = $this->device($user, 'denied-installation-key');
        $todo = $this->todo($user);
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        NotificationDelivery::create([
            'id' => (string) Str::uuid(), 'user_id' => $user->getKey(), 'todo_id' => $todo->getKey(),
            'rule_id' => $rule->getKey(), 'device_id' => $device->getKey(), 'scheduled_at' => '2026-12-17 00:00:00', 'status' => 'queued',
        ]);

        $this->withToken($token)->postJson('/api/v1/me/devices', [
            'installation_key' => 'denied-installation-key', 'platform' => 'android', 'os_permission_status' => 'denied',
        ])->assertCreated();

        self::assertDatabaseHas('notification_deliveries', ['device_id' => $device->getKey(), 'status' => 'cancelled']);
    }

    private function register(string $email): string
    {
        return (string) $this->postJson('/api/v1/auth/register', [
            'email' => $email, 'password' => 'correct-horse-battery-staple', 'password_confirmation' => 'correct-horse-battery-staple',
        ])->assertCreated()->json('data.access_token');
    }

    private function todo(User $user): Todo
    {
        return $user->todos()->create([
            'title' => 'Notification lifecycle task', 'category_code' => 'unknown', 'importance_code' => 'unknown',
            'due_at' => '2026-12-20', 'status_code' => 'open', 'created_from' => 'manual',
        ]);
    }

    private function device(User $user, string $key): UserDevice
    {
        return UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', $key), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => $key.'-token', 'os_permission_status' => 'granted',
        ]);
    }
}
