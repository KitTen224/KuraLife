<?php

namespace Tests\Feature;

use App\Jobs\DispatchNotificationDeliveryJob;
use App\Models\NotificationDelivery;
use App\Models\NotificationSetting;
use App\Models\TodoNotificationRule;
use App\Models\User;
use App\Models\UserDevice;
use App\Notifications\MockNotificationProvider;
use App\Notifications\NotificationProvider;
use App\Notifications\NotificationProviderResult;
use App\Support\NotificationDeliveryDispatchService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Tests\TestCase;

final class NotificationDeliveryDispatchTest extends TestCase
{
    use RefreshDatabase;

    public function test_accepted_dispatch_stores_message_and_private_payload(): void
    {
        $delivery = $this->delivery();
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::accepted('mock-message-1'));

        app(NotificationDeliveryDispatchService::class)->dispatchDue(now: CarbonImmutable::parse('2026-12-17 09:01:00', 'Asia/Tokyo'));

        $delivery = $delivery->fresh();
        self::assertSame('accepted', $delivery->status);
        self::assertSame('mock-message-1', $delivery->provider_message_id);
        self::assertNotNull($delivery->sent_at);
        self::assertSame(['title', 'body', 'data'], array_keys($provider->sent()[0]['payload']));
        self::assertSame(['todo_id'], array_keys($provider->sent()[0]['payload']['data']));
        self::assertStringNotContainsString('amount', json_encode($provider->sent()[0]['payload']));
        self::assertStringNotContainsString('payment', strtolower(json_encode($provider->sent()[0]['payload'])));
    }

    public function test_temporary_error_retries_same_jst_date_then_stops_after_three_attempts(): void
    {
        $delivery = $this->delivery();
        $provider = app(NotificationProvider::class);
        $provider->queue(
            NotificationProviderResult::temporary('busy', 60),
            NotificationProviderResult::temporary('busy', 60),
            NotificationProviderResult::temporary('busy', 60),
        );
        $dispatch = app(NotificationDeliveryDispatchService::class);
        $dispatch->dispatchOne((string) $delivery->getKey(), CarbonImmutable::parse('2026-12-17 09:00:00', 'Asia/Tokyo'));
        self::assertSame('retry_wait', $delivery->fresh()->status);
        $retryAt = CarbonImmutable::instance($delivery->fresh()->next_attempt_at);
        $dispatch->dispatchOne((string) $delivery->getKey(), $retryAt->addSecond());
        $retryAt = CarbonImmutable::instance($delivery->fresh()->next_attempt_at);
        $dispatch->dispatchOne((string) $delivery->getKey(), $retryAt->addSecond());

        self::assertSame('failed', $delivery->fresh()->status);
        self::assertSame(3, $delivery->fresh()->attempt_count);
    }

    public function test_permanent_and_invalid_token_fail_and_invalid_token_revokes_device(): void
    {
        $permanent = $this->delivery();
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::permanent('credential_error'));
        app(NotificationDeliveryDispatchService::class)->dispatchOne((string) $permanent->getKey(), $this->jstNow());
        self::assertSame('failed', $permanent->fresh()->status);

        $invalid = $this->delivery('invalid');
        $provider->queue(NotificationProviderResult::invalidToken());
        app(NotificationDeliveryDispatchService::class)->dispatchOne((string) $invalid->getKey(), $this->jstNow());
        self::assertSame('failed', $invalid->fresh()->status);
        self::assertNotNull($invalid->device->fresh()->revoked_at);
        self::assertNull($invalid->device->fresh()->push_token_encrypted);
    }

    public function test_unknown_is_terminal_and_not_dispatched_again(): void
    {
        $delivery = $this->delivery();
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::unknown());
        $dispatch = app(NotificationDeliveryDispatchService::class);
        $dispatch->dispatchOne((string) $delivery->getKey(), $this->jstNow());
        self::assertSame('unknown', $delivery->fresh()->status);
        self::assertFalse($dispatch->dispatchOne((string) $delivery->getKey(), $this->jstNow()));
        self::assertCount(0, $provider->sent());
    }

    public function test_cutoff_does_not_schedule_retry_past_scheduled_jst_date(): void
    {
        $delivery = $this->delivery();
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::temporary('busy', 60));
        app(NotificationDeliveryDispatchService::class)->dispatchOne((string) $delivery->getKey(), CarbonImmutable::parse('2026-12-17 23:59:30', 'Asia/Tokyo'));
        self::assertSame('failed', $delivery->fresh()->status);
        self::assertSame('retry_window_closed', $delivery->fresh()->error_code);
    }

    public function test_dispatch_command_processes_only_today_and_marks_interrupted_sending_unknown(): void
    {
        $today = $this->delivery();
        $old = $this->delivery('old', 'sending');
        $old->update(['scheduled_at' => CarbonImmutable::parse('2026-12-16 00:00:00', 'UTC')]);
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::accepted('command-message'));
        CarbonImmutable::setTestNow($this->jstNow());

        $this->artisan('notifications:dispatch', ['--limit' => 10])->assertExitCode(0);

        self::assertSame('accepted', $today->fresh()->status);
        self::assertSame('unknown', $old->fresh()->status);
    }

    public function test_queued_delivery_is_not_dispatched_before_scheduled_at(): void
    {
        $delivery = $this->delivery();
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::accepted('too-early'));

        self::assertFalse(app(NotificationDeliveryDispatchService::class)->dispatchOne(
            (string) $delivery->getKey(),
            CarbonImmutable::parse('2026-12-17 08:59:00', 'Asia/Tokyo'),
        ));
        self::assertSame('queued', $delivery->fresh()->status);
        self::assertCount(0, $provider->sent());
    }

    public function test_due_date_change_cancels_delivery_before_send(): void
    {
        $delivery = $this->delivery();
        $delivery->todo->update(['due_at' => '2026-12-21']);
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::accepted('not-sent'));

        self::assertTrue(app(NotificationDeliveryDispatchService::class)->dispatchOne(
            (string) $delivery->getKey(),
            $this->jstNow(),
        ));
        self::assertSame('cancelled', $delivery->fresh()->status);
        self::assertSame('ineligible', $delivery->fresh()->error_code);
        self::assertCount(0, $provider->sent());
    }

    public function test_invalid_token_cancels_other_pending_deliveries_for_device(): void
    {
        $delivery = $this->delivery('invalid');
        $pending = $this->delivery('pending');
        $pending->update(['device_id' => $delivery->device_id]);
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::invalidToken());

        app(NotificationDeliveryDispatchService::class)->dispatchOne((string) $delivery->getKey(), $this->jstNow());

        self::assertSame('failed', $delivery->fresh()->status);
        self::assertSame('cancelled', $pending->fresh()->status);
        self::assertSame('invalid_token', $pending->fresh()->error_code);
    }

    public function test_dispatch_job_executes_one_delivery(): void
    {
        $delivery = $this->delivery();
        $provider = app(NotificationProvider::class);
        $provider->queue(NotificationProviderResult::accepted('job-message'));
        CarbonImmutable::setTestNow($this->jstNow());

        (new DispatchNotificationDeliveryJob((string) $delivery->getKey()))->handle(app(NotificationDeliveryDispatchService::class));

        self::assertSame('accepted', $delivery->fresh()->status);
        self::assertSame('job-message', $delivery->fresh()->provider_message_id);
    }

    private function delivery(string $suffix = 'default', string $status = 'queued'): NotificationDelivery
    {
        $user = User::factory()->create();
        NotificationSetting::create(['user_id' => $user->getKey(), 'app_notification_enabled' => true]);
        $todo = $user->todos()->create([
            'title' => 'Renew residence card', 'category_code' => 'administrative', 'importance_code' => 'high',
            'due_at' => '2026-12-20', 'status_code' => 'open', 'created_from' => 'manual', 'amount_minor' => 999,
        ]);
        $rule = TodoNotificationRule::create(['todo_id' => $todo->getKey(), 'lead_days' => 3, 'enabled' => true]);
        $device = UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', $suffix.'-installation'), 'platform' => 'android',
            'push_token_encrypted' => Crypt::encryptString('secret-'.$suffix), 'push_token_hash' => hash('sha256', 'secret-'.$suffix),
            'os_permission_status' => 'granted',
        ]);

        return NotificationDelivery::create([
            'user_id' => $user->getKey(), 'todo_id' => $todo->getKey(), 'rule_id' => $rule->getKey(), 'device_id' => $device->getKey(),
            'scheduled_at' => CarbonImmutable::parse('2026-12-17 00:00:00', 'UTC'), 'status' => $status, 'attempt_count' => 0,
        ]);
    }

    private function jstNow(): CarbonImmutable
    {
        return CarbonImmutable::parse('2026-12-17 09:00:00', 'Asia/Tokyo');
    }
}
