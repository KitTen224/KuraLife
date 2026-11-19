<?php

namespace Tests\Feature;

use App\Models\NotificationDelivery;
use App\Models\TodoNotificationRule;
use App\Models\User;
use App\Models\UserDevice;
use App\Support\NotificationDeliveryService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

final class TodoNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_todo_notification_is_opt_in_and_can_be_updated_independently(): void
    {
        $token = $this->register('notification-owner@example.com');

        $created = $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Renew residence card',
            'category_code' => 'administrative',
            'importance_code' => 'high',
            'due_at' => '2026-12-20',
        ])->assertCreated()
            ->assertJsonPath('data.todo.notification.enabled', false)
            ->assertJsonPath('data.todo.notification.lead_days', [3, 1]);
        $todoId = (int) $created->json('data.todo.todo_id');

        $this->withToken($token)->patchJson('/api/v1/todos/'.$todoId, [
            'notification' => ['enabled' => true, 'lead_days' => [7, 1]],
        ])->assertOk()
            ->assertJsonPath('data.todo.notification.enabled', true)
            ->assertJsonPath('data.todo.notification.lead_days', [7, 1]);

        $this->assertDatabaseHas('todo_notification_rules', ['todo_id' => $todoId, 'lead_days' => 7, 'enabled' => true]);
        $this->assertDatabaseHas('todo_notification_rules', ['todo_id' => $todoId, 'lead_days' => 1, 'enabled' => true]);

        $this->withToken($token)->patchJson('/api/v1/todos/'.$todoId, [
            'notification' => ['enabled' => false],
        ])->assertOk()
            ->assertJsonPath('data.todo.notification.enabled', false);
        self::assertSame(2, TodoNotificationRule::query()->where('todo_id', $todoId)->count());
        self::assertSame(0, TodoNotificationRule::query()->where('todo_id', $todoId)->where('enabled', true)->count());
    }

    public function test_todo_notification_update_preserves_referenced_rules_and_cancels_stale_rows(): void
    {
        $email = 'notification-delivery-update@example.com';
        $token = $this->register($email);
        $created = $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Referenced task', 'category_code' => 'administrative', 'importance_code' => 'low',
            'due_at' => '2026-12-20', 'notification' => ['enabled' => true, 'lead_days' => [3]],
        ])->assertCreated();
        $todoId = (int) $created->json('data.todo.todo_id');
        $userId = (int) User::query()->where('email', $email)->value('id');
        $ruleId = (int) TodoNotificationRule::query()->where('todo_id', $todoId)->value('id');
        $device = UserDevice::create([
            'user_id' => $userId, 'device_key_hash' => hash('sha256', 'rule-update-device'), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'rule-update-token', 'os_permission_status' => 'granted',
        ]);
        foreach (['queued', 'accepted'] as $index => $status) {
            NotificationDelivery::create([
                'id' => (string) Str::uuid(), 'user_id' => $userId, 'todo_id' => $todoId, 'rule_id' => $ruleId,
                'device_id' => $device->getKey(), 'scheduled_at' => CarbonImmutable::parse('2026-12-17 00:00:00', 'UTC')->addDays($index), 'status' => $status,
            ]);
        }

        $this->withToken($token)->patchJson('/api/v1/todos/'.$todoId, [
            'notification' => ['enabled' => false],
        ])->assertOk();

        self::assertSame(['cancelled', 'accepted'], NotificationDelivery::query()->orderBy('created_at')->pluck('status')->all());
        self::assertDatabaseHas('todo_notification_rules', ['id' => $ruleId, 'enabled' => false]);
    }

    public function test_due_date_change_cancels_old_delivery_and_recalculates_on_new_jst_date(): void
    {
        $email = 'notification-due-change@example.com';
        $token = $this->register($email);
        $created = $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Due date task', 'category_code' => 'administrative', 'importance_code' => 'low',
            'due_at' => '2026-12-20', 'notification' => ['enabled' => true, 'lead_days' => [3]],
        ])->assertCreated();
        $todoId = (int) $created->json('data.todo.todo_id');
        $user = User::query()->where('email', $email)->firstOrFail();
        $rule = TodoNotificationRule::query()->where('todo_id', $todoId)->firstOrFail();
        $device = UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'due-change'), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'due-change-token', 'os_permission_status' => 'granted',
        ]);
        NotificationDelivery::create([
            'id' => (string) Str::uuid(), 'user_id' => $user->getKey(), 'todo_id' => $todoId, 'rule_id' => $rule->getKey(),
            'device_id' => $device->getKey(), 'scheduled_at' => '2026-12-17 00:00:00', 'status' => 'queued',
        ]);

        $this->withToken($token)->patchJson('/api/v1/todos/'.$todoId, ['due_at' => '2026-12-21'])->assertOk();

        self::assertDatabaseHas('notification_deliveries', ['todo_id' => $todoId, 'status' => 'cancelled']);
        self::assertSame(1, app(NotificationDeliveryService::class)->generateForDate('2026-12-18'));
    }

    public function test_complete_and_delete_cancel_queued_deliveries(): void
    {
        $email = 'notification-terminal-hooks@example.com';
        $token = $this->register($email);
        $user = User::query()->where('email', $email)->firstOrFail();
        $todoIds = [];
        foreach (['Complete task', 'Delete task'] as $title) {
            $todoIds[] = (int) $this->withToken($token)->postJson('/api/v1/todos', [
                'title' => $title, 'category_code' => 'administrative', 'importance_code' => 'low', 'due_at' => '2026-12-20',
            ])->assertCreated()->json('data.todo.todo_id');
        }
        $device = UserDevice::create([
            'user_id' => $user->getKey(), 'device_key_hash' => hash('sha256', 'terminal-hooks'), 'platform' => 'android',
            'push_token_encrypted' => 'encrypted', 'push_token_hash' => 'terminal-hooks-token', 'os_permission_status' => 'granted',
        ]);
        foreach ($todoIds as $todoId) {
            $rule = TodoNotificationRule::create(['todo_id' => $todoId, 'lead_days' => 3, 'enabled' => true]);
            NotificationDelivery::create([
                'id' => (string) Str::uuid(), 'user_id' => $user->getKey(), 'todo_id' => $todoId, 'rule_id' => $rule->getKey(),
                'device_id' => $device->getKey(), 'scheduled_at' => '2026-12-17 00:00:00', 'status' => 'queued',
            ]);
        }

        $this->withToken($token)->postJson('/api/v1/todos/'.$todoIds[0].'/complete')->assertOk();
        $this->withToken($token)->deleteJson('/api/v1/todos/'.$todoIds[1])->assertOk();

        self::assertSame(0, NotificationDelivery::query()->whereIn('todo_id', $todoIds)->where('status', '!=', 'cancelled')->count());
    }

    public function test_notification_validation_and_owner_isolation_are_enforced(): void
    {
        $ownerToken = $this->register('notification-owner-two@example.com');
        $otherToken = $this->register('notification-other@example.com');
        $todoId = $this->withToken($ownerToken)->postJson('/api/v1/todos', [
            'title' => 'Owner task', 'category_code' => 'administrative', 'importance_code' => 'low',
        ])->assertCreated()->json('data.todo.todo_id');

        $this->withToken($ownerToken)->patchJson('/api/v1/todos/'.$todoId, [
            'notification' => ['enabled' => true, 'lead_days' => [1, 3, 7]],
        ])->assertStatus(422)->assertJsonPath('error.code', 'VALIDATION_ERROR');
        $this->withToken($otherToken)->patchJson('/api/v1/todos/'.$todoId, [
            'notification' => ['enabled' => true, 'lead_days' => [1]],
        ])->assertNotFound();
        self::assertSame(0, TodoNotificationRule::query()->count());
    }

    public function test_task_plan_notification_combo_is_atomic_and_idempotent(): void
    {
        $token = $this->register('notification-plan-owner@example.com');
        $payload = [
            'title' => 'Complete procedure',
            'document_type_code' => 'official_notice',
            'document_importance_code' => 'medium',
            'due_at' => '2026-12-20',
            'notification' => ['enabled' => true, 'lead_days' => [3, 1]],
            'goal' => [
                'title' => 'Complete procedure', 'category_code' => 'administrative', 'importance_code' => 'high',
                'due_at' => '2026-12-20', 'source_page_no' => 1,
            ],
            'subtasks' => [[
                'candidate_key' => 'notification-subtask', 'title' => 'Prepare documents', 'category_code' => 'administrative',
                'importance_code' => 'medium', 'due_at' => '2026-12-19',
            ]],
        ];

        $first = $this->withToken($token)->postJson('/api/v1/task-plans', $payload, ['Idempotency-Key' => 'notification-plan-001'])
            ->assertCreated()
            ->assertJsonPath('data.task_plan.goal.notification.enabled', true)
            ->assertJsonPath('data.task_plan.subtasks.0.notification.lead_days', [3, 1]);
        $planId = (int) $first->json('data.task_plan.task_plan_id');
        self::assertSame(4, TodoNotificationRule::query()->whereHas('todo', fn ($query) => $query->where('task_plan_id', $planId))->count());

        $this->withToken($token)->postJson('/api/v1/task-plans', $payload, ['Idempotency-Key' => 'notification-plan-001'])
            ->assertOk()->assertJsonPath('data.task_plan.task_plan_id', $planId);
        self::assertSame(4, TodoNotificationRule::query()->whereHas('todo', fn ($query) => $query->where('task_plan_id', $planId))->count());
    }

    private function register(string $email): string
    {
        return (string) $this->postJson('/api/v1/auth/register', [
            'email' => $email,
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ])->assertCreated()->json('data.access_token');
    }
}
