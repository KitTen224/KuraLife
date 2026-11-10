<?php

namespace Tests\Feature;

use App\Models\PaymentRecord;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class TodoPaymentDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_manual_todo_lifecycle_filters_and_idempotent_completion(): void
    {
        $token = $this->register('todo-owner@example.com');

        $created = $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Renew residence card',
            'action' => 'Prepare the required documents',
            'category_code' => 'administrative',
            'importance_code' => 'high',
            'due_at' => now('Asia/Tokyo')->addDays(2)->format('Y-m-d'),
            'amount_minor' => 5000,
            'currency_code' => 'JPY',
        ])->assertCreated()->assertJsonPath('data.todo.status_code', 'open');
        $todoId = $created->json('data.todo.todo_id');

        $this->withToken($token)->getJson('/api/v1/todos?view=due_soon')
            ->assertOk()->assertJsonCount(1, 'data.todos');

        $this->withToken($token)->patchJson('/api/v1/todos/'.$todoId, ['title' => 'Renew residence card updated'])
            ->assertOk()->assertJsonPath('data.todo.title', 'Renew residence card updated');

        $completed = $this->withToken($token)->postJson('/api/v1/todos/'.$todoId.'/complete')
            ->assertOk()->assertJsonPath('data.todo.status_code', 'completed');
        $completedAt = $completed->json('data.todo.completed_at');

        $this->withToken($token)->postJson('/api/v1/todos/'.$todoId.'/complete')
            ->assertOk()->assertJsonPath('data.todo.completed_at', $completedAt);

        $this->withToken($token)->getJson('/api/v1/todos?view=completed')
            ->assertOk()->assertJsonCount(1, 'data.todos');
    }

    public function test_todo_ownership_and_delete_unlinks_payment_without_deleting_history(): void
    {
        $ownerToken = $this->register('todo-owner-two@example.com');
        $otherToken = $this->register('todo-other@example.com');

        $todoId = $this->withToken($ownerToken)->postJson('/api/v1/todos', [
            'title' => 'Pay utility bill',
            'category_code' => 'utility',
        ])->assertCreated()->json('data.todo.todo_id');

        $paymentId = $this->withToken($ownerToken)->postJson('/api/v1/payment-records', [
            'todo_id' => $todoId,
            'record_title' => 'Electricity bill',
            'category_code' => 'utility',
            'billing_month' => '2026-11',
            'payment_state' => 'unpaid',
            'amount_minor' => 12000,
            'currency_code' => 'JPY',
        ])->assertCreated()->json('data.payment_record.payment_record_id');

        $this->withToken($otherToken)->getJson('/api/v1/todos/'.$todoId)->assertNotFound();
        $this->withToken($otherToken)->getJson('/api/v1/payment-records/'.$paymentId)->assertNotFound();

        $this->withToken($ownerToken)->deleteJson('/api/v1/todos/'.$todoId)
            ->assertOk()->assertJsonPath('data.deleted', true);

        self::assertDatabaseHas('payment_records', [
            'id' => $paymentId,
            'user_id' => $this->userIdFor('todo-owner-two@example.com'),
            'todo_id' => null,
        ]);
        $this->withToken($ownerToken)->getJson('/api/v1/todos/'.$todoId)->assertNotFound();
    }

    public function test_payment_crud_month_filter_multiple_records_and_state_semantics(): void
    {
        $token = $this->register('payment-owner@example.com');

        $payload = [
            'record_title' => 'National tax',
            'category_code' => 'tax',
            'billing_month' => '2026-11',
            'issued_at' => '2026-11-01',
            'due_at' => '2026-11-30',
            'payment_state' => 'unpaid',
            'amount_minor' => 30000,
            'currency_code' => 'JPY',
        ];
        $first = $this->withToken($token)->postJson('/api/v1/payment-records', $payload)->assertCreated();
        $firstId = $first->json('data.payment_record.payment_record_id');
        $this->withToken($token)->postJson('/api/v1/payment-records', [...$payload, 'record_title' => 'Second tax record'])
            ->assertCreated();

        $this->withToken($token)->getJson('/api/v1/payment-records?billing_month=2026-11')
            ->assertOk()->assertJsonCount(2, 'data.payment_records');
        $this->withToken($token)->getJson('/api/v1/dashboard/payments?billing_month=2026-11')
            ->assertOk()->assertJsonCount(2, 'data.payment_records');

        $this->withToken($token)->patchJson('/api/v1/payment-records/'.$firstId, [
            'payment_state' => 'paid_by_user',
            'paid_at' => '2026-11-15',
        ])->assertOk()->assertJsonPath('data.payment_record.payment_state', 'paid_by_user');

        $this->withToken($token)->getJson('/api/v1/payment-records/'.$firstId)
            ->assertOk()->assertJsonMissingPath('data.payment_record.user_id');
        $this->withToken($token)->deleteJson('/api/v1/payment-records/'.$firstId)
            ->assertNoContent();
        self::assertDatabaseMissing('payment_records', ['id' => $firstId]);
    }

    public function test_payment_rejects_cross_user_todo_and_invalid_money_or_dates(): void
    {
        $ownerToken = $this->register('payment-owner-two@example.com');
        $otherToken = $this->register('payment-other-two@example.com');
        $todoId = $this->withToken($ownerToken)->postJson('/api/v1/todos', ['title' => 'Owner task'])
            ->assertCreated()->json('data.todo.todo_id');

        $this->withToken($otherToken)->postJson('/api/v1/payment-records', [
            'record_title' => 'Cross owner',
            'category_code' => 'unknown',
            'todo_id' => $todoId,
            'payment_state' => 'unpaid',
        ])->assertNotFound();

        $this->withToken($ownerToken)->postJson('/api/v1/payment-records', [
            'record_title' => 'Invalid money',
            'category_code' => 'unknown',
            'billing_month' => '2026-11',
            'due_at' => '2026-10-01',
            'issued_at' => '2026-11-01',
            'payment_state' => 'unpaid',
            'amount_minor' => 10,
        ])->assertStatus(422)->assertJsonPath('error.code', 'VALIDATION_ERROR');
    }

    public function test_payment_partial_patch_validates_existing_date_consistency_and_month_input(): void
    {
        $token = $this->register('payment-partial-patch@example.com');
        $paymentId = $this->withToken($token)->postJson('/api/v1/payment-records', [
            'record_title' => 'Partial patch record',
            'category_code' => 'utility',
            'billing_month' => '2026-11',
            'issued_at' => '2026-11-10',
            'due_at' => '2026-11-20',
            'payment_state' => 'unpaid',
        ])->assertCreated()->json('data.payment_record.payment_record_id');

        $this->withToken($token)->patchJson('/api/v1/payment-records/'.$paymentId, [
            'issued_at' => '2026-11-25',
        ])->assertStatus(422)->assertJsonPath('error.code', 'VALIDATION_ERROR');

        $this->withToken($token)->patchJson('/api/v1/payment-records/'.$paymentId, [
            'billing_month' => '2026-12',
        ])->assertOk()->assertJsonPath('data.payment_record.billing_month', '2026-12');
    }

    public function test_due_date_sort_places_nulls_last_for_todos_and_payments(): void
    {
        $token = $this->register('null-sort@example.com');
        $this->withToken($token)->postJson('/api/v1/todos', ['title' => 'No due date'])->assertCreated();
        $datedTodoId = $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Dated task',
            'due_at' => '2026-11-30',
        ])->assertCreated()->json('data.todo.todo_id');

        $this->withToken($token)->getJson('/api/v1/todos?sort=due_at_asc')
            ->assertOk()->assertJsonPath('data.todos.0.todo_id', $datedTodoId);

        $this->withToken($token)->postJson('/api/v1/payment-records', [
            'record_title' => 'No due payment', 'category_code' => 'utility', 'payment_state' => 'unpaid',
        ])->assertCreated();
        $datedPaymentId = $this->withToken($token)->postJson('/api/v1/payment-records', [
            'record_title' => 'Dated payment', 'category_code' => 'utility', 'due_at' => '2026-11-30', 'payment_state' => 'unpaid',
        ])->assertCreated()->json('data.payment_record.payment_record_id');

        $this->withToken($token)->getJson('/api/v1/payment-records')
            ->assertOk()->assertJsonPath('data.payment_records.0.payment_record_id', $datedPaymentId);
    }

    public function test_todo_detail_exposes_linked_payment_record_ids(): void
    {
        $token = $this->register('todo-detail-payment-ids@example.com');
        $todoId = $this->withToken($token)->postJson('/api/v1/todos', ['title' => 'Linked detail'])
            ->assertCreated()->json('data.todo.todo_id');
        $paymentId = $this->withToken($token)->postJson('/api/v1/payment-records', [
            'todo_id' => $todoId, 'record_title' => 'Linked payment', 'category_code' => 'utility', 'payment_state' => 'unpaid',
        ])->assertCreated()->json('data.payment_record.payment_record_id');

        $this->withToken($token)->getJson('/api/v1/todos/'.$todoId)
            ->assertOk()->assertJsonPath('data.todo.payment_record_ids.0', $paymentId);
    }

    public function test_dashboard_aggregates_todos_and_keeps_currency_totals_separate(): void
    {
        $token = $this->register('dashboard-owner@example.com');
        $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Overdue task', 'category_code' => 'administrative', 'due_at' => now('Asia/Tokyo')->subDay()->format('Y-m-d'),
        ])->assertCreated();
        $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Upcoming task', 'category_code' => 'school', 'due_at' => now('Asia/Tokyo')->addDay()->format('Y-m-d'),
        ])->assertCreated();
        $completedId = $this->withToken($token)->postJson('/api/v1/todos', ['title' => 'Done task'])
            ->assertCreated()->json('data.todo.todo_id');
        $this->withToken($token)->postJson('/api/v1/todos/'.$completedId.'/complete')->assertOk();

        foreach ([['amount_minor' => 1000, 'currency_code' => 'JPY'], ['amount_minor' => 20, 'currency_code' => 'USD']] as $money) {
            $this->withToken($token)->postJson('/api/v1/payment-records', [
                'record_title' => 'Monthly record', 'category_code' => 'utility', 'billing_month' => now('Asia/Tokyo')->format('Y-m'),
                'payment_state' => 'paid_by_user', 'paid_at' => now('Asia/Tokyo')->format('Y-m-d'), ...$money,
            ])->assertCreated();
        }

        $this->withToken($token)->getJson('/api/v1/dashboard?billing_month='.now('Asia/Tokyo')->format('Y-m'))
            ->assertOk()
            ->assertJsonPath('data.priority_summary.open_count', 2)
            ->assertJsonPath('data.priority_summary.completed_count', 1)
            ->assertJsonPath('data.priority_summary.overdue_count', 1)
            ->assertJsonPath('data.priority_summary.due_soon_count', 1)
            ->assertJsonCount(2, 'data.payment_summary.totals_by_currency');
    }

    private function register(string $email): string
    {
        return (string) $this->postJson('/api/v1/auth/register', [
            'email' => $email,
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ])->assertCreated()->json('data.access_token');
    }

    private function userIdFor(string $email): int
    {
        return (int) \App\Models\User::query()->where('email_normalized', $email)->value('id');
    }
}
