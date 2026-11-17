<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class PaymentSynchronizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_completing_payment_todo_marks_linked_occurrence_once(): void
    {
        $token = $this->register('payment-sync-todo@example.com');
        $todoId = $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Pay the electricity bill',
            'category_code' => 'utility',
        ])->assertCreated()->json('data.todo.todo_id');
        $paymentId = $this->withToken($token)->postJson('/api/v1/payment-records', [
            'todo_id' => $todoId,
            'record_title' => 'Electricity bill',
            'category_code' => 'utility',
            'billing_month' => '2026-11',
            'payment_state' => 'unpaid',
        ])->assertCreated()->json('data.payment_record.payment_record_id');

        $completed = $this->withToken($token)->postJson('/api/v1/todos/'.$todoId.'/complete')
            ->assertOk()
            ->assertJsonPath('data.todo.status_code', 'completed');
        $completedAt = substr((string) $completed->json('data.todo.completed_at'), 0, 10);

        $this->withToken($token)->getJson('/api/v1/payment-records/'.$paymentId)
            ->assertOk()
            ->assertJsonPath('data.payment_record.payment_state', 'paid_by_user')
            ->assertJsonPath('data.payment_record.paid_at', $completedAt);
        $this->withToken($token)->postJson('/api/v1/todos/'.$todoId.'/complete')
            ->assertOk()
            ->assertJsonPath('data.todo.completed_at', $completed->json('data.todo.completed_at'));
    }

    public function test_marking_linked_payment_paid_completes_the_open_todo(): void
    {
        $token = $this->register('payment-sync-bills@example.com');
        $todoId = $this->withToken($token)->postJson('/api/v1/todos', [
            'title' => 'Pay the internet bill',
            'category_code' => 'utility',
        ])->assertCreated()->json('data.todo.todo_id');
        $paymentId = $this->withToken($token)->postJson('/api/v1/payment-records', [
            'todo_id' => $todoId,
            'record_title' => 'Internet bill',
            'category_code' => 'utility',
            'billing_month' => '2026-11',
            'payment_state' => 'unpaid',
        ])->assertCreated()->json('data.payment_record.payment_record_id');

        $this->withToken($token)->patchJson('/api/v1/payment-records/'.$paymentId, [
            'payment_state' => 'paid_by_user',
        ])->assertOk()
            ->assertJsonPath('data.payment_record.payment_state', 'paid_by_user')
            ->assertJsonPath('data.payment_record.paid_at', now('Asia/Tokyo')->format('Y-m-d'));

        $this->withToken($token)->getJson('/api/v1/todos/'.$todoId)
            ->assertOk()
            ->assertJsonPath('data.todo.status_code', 'completed');
    }

    public function test_schedule_link_is_owner_scoped_and_category_consistent(): void
    {
        $ownerToken = $this->register('payment-sync-owner@example.com');
        $otherToken = $this->register('payment-sync-other@example.com');
        $scheduleId = $this->withToken($ownerToken)->postJson('/api/v1/payment-schedules', [
            'schedule_title' => 'Rent',
            'category_code' => 'housing',
            'payment_method' => 'bank_transfer',
            'start_month' => '2026-01',
            'end_month' => '2026-12',
        ])->assertCreated()->json('data.payment_schedule.payment_schedule_id');

        $this->withToken($otherToken)->postJson('/api/v1/payment-records', [
            'payment_schedule_id' => $scheduleId,
            'record_title' => 'Other user record',
            'category_code' => 'housing',
            'payment_state' => 'unpaid',
        ])->assertNotFound();
        $this->withToken($ownerToken)->postJson('/api/v1/payment-records', [
            'payment_schedule_id' => $scheduleId,
            'record_title' => 'Wrong category',
            'category_code' => 'utility',
            'payment_state' => 'unpaid',
        ])->assertStatus(422)->assertJsonPath('error.details.category_code.0', 'category_code must match the linked payment schedule.');

        $this->withToken($ownerToken)->postJson('/api/v1/payment-records', [
            'payment_schedule_id' => $scheduleId,
            'record_title' => 'Rent November',
            'category_code' => 'housing',
            'billing_month' => '2026-11',
            'payment_state' => 'unpaid',
        ])->assertCreated();
        $this->withToken($ownerToken)->postJson('/api/v1/payment-records', [
            'payment_schedule_id' => $scheduleId,
            'record_title' => 'Duplicate rent November',
            'category_code' => 'housing',
            'billing_month' => '2026-11',
            'payment_state' => 'unpaid',
        ])->assertStatus(422)->assertJsonPath('error.details.billing_month.0', 'Only one payment occurrence is allowed per schedule and month.');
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
