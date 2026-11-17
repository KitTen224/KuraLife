<?php

namespace Tests\Feature;

use App\Models\PaymentSchedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class PaymentScheduleTest extends TestCase
{
    use RefreshDatabase;

    public function test_schedule_crud_normalizes_months_and_lists_only_owned_schedules(): void
    {
        $ownerToken = $this->register('schedule-owner@example.com');
        $otherToken = $this->register('schedule-other@example.com');

        $created = $this->withToken($ownerToken)->postJson('/api/v1/payment-schedules', [
            'schedule_title' => 'Apartment rent',
            'category_code' => 'housing',
            'payment_method' => 'bank_transfer',
            'start_month' => '2026-04',
            'end_month' => '2027-03',
        ])->assertCreated()
            ->assertJsonPath('data.payment_schedule.schedule_title', 'Apartment rent')
            ->assertJsonPath('data.payment_schedule.start_month', '2026-04')
            ->assertJsonPath('data.payment_schedule.end_month', '2027-03');
        $scheduleId = (int) $created->json('data.payment_schedule.payment_schedule_id');

        $this->withToken($ownerToken)->getJson('/api/v1/payment-schedules')
            ->assertOk()
            ->assertJsonCount(1, 'data.payment_schedules')
            ->assertJsonPath('data.payment_schedules.0.payment_schedule_id', $scheduleId);
        $this->withToken($otherToken)->getJson('/api/v1/payment-schedules')
            ->assertOk()
            ->assertJsonCount(0, 'data.payment_schedules');
    }

    public function test_schedule_rejects_invalid_method_category_and_range(): void
    {
        $token = $this->register('schedule-validation@example.com');

        $this->withToken($token)->postJson('/api/v1/payment-schedules', [
            'schedule_title' => 'Invalid schedule',
            'category_code' => 'not-a-category',
            'payment_method' => 'cash',
            'start_month' => '2027-03',
            'end_month' => '2026-04',
        ])->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_ERROR')
            ->assertJsonStructure(['error' => ['details' => ['category_code', 'payment_method']]]);

        $this->withToken($token)->postJson('/api/v1/payment-schedules', [
            'schedule_title' => 'Backwards range',
            'category_code' => 'utility',
            'payment_method' => 'convenience_store',
            'start_month' => '2027-03',
            'end_month' => '2026-04',
        ])->assertStatus(422)
            ->assertJsonPath('error.details.end_month.0', 'end_month must not be earlier than start_month.');

        $this->withToken($token)->postJson('/api/v1/payment-schedules', [
            'schedule_title' => 'Bad day',
            'category_code' => 'utility',
            'payment_method' => 'convenience_store',
            'start_month' => '2026-04-02',
            'end_month' => '2026-05-01',
        ])->assertStatus(422)
            ->assertJsonPath('error.details.start_month.0', 'start_month must be the first day of a month.');
    }

    public function test_schedule_update_and_delete_are_owner_scoped(): void
    {
        $ownerToken = $this->register('schedule-owner-actions@example.com');
        $otherToken = $this->register('schedule-other-actions@example.com');

        $created = $this->withToken($ownerToken)->postJson('/api/v1/payment-schedules', [
            'schedule_title' => 'Internet',
            'category_code' => 'utility',
            'payment_method' => 'automatic_card',
            'start_month' => '2026-01',
            'end_month' => '2026-12',
        ])->assertCreated();
        $scheduleId = (int) $created->json('data.payment_schedule.payment_schedule_id');

        $this->withToken($otherToken)->patchJson('/api/v1/payment-schedules/'.$scheduleId, ['schedule_title' => 'Should not change'])
            ->assertNotFound();
        $this->withToken($ownerToken)->patchJson('/api/v1/payment-schedules/'.$scheduleId, [
            'schedule_title' => 'Home internet',
            'end_month' => '2027-01',
        ])->assertOk()
            ->assertJsonPath('data.payment_schedule.schedule_title', 'Home internet')
            ->assertJsonPath('data.payment_schedule.end_month', '2027-01');

        $this->withToken($otherToken)->deleteJson('/api/v1/payment-schedules/'.$scheduleId)->assertNotFound();
        $this->withToken($ownerToken)->deleteJson('/api/v1/payment-schedules/'.$scheduleId)->assertNoContent();
        self::assertDatabaseMissing('payment_schedules', ['id' => $scheduleId]);
        self::assertSame(0, PaymentSchedule::query()->whereKey($scheduleId)->count());
    }

    public function test_schedule_exposes_its_payment_occurrences_without_mixing_other_records(): void
    {
        $token = $this->register('schedule-occurrence@example.com');
        $scheduleId = $this->withToken($token)->postJson('/api/v1/payment-schedules', [
            'schedule_title' => 'Electricity',
            'category_code' => 'utility',
            'payment_method' => 'convenience_store',
            'start_month' => '2026-01',
            'end_month' => '2026-12',
        ])->assertCreated()->json('data.payment_schedule.payment_schedule_id');

        $todoId = $this->withToken($token)->postJson('/api/v1/todos', ['title' => 'Pay electricity'])
            ->assertCreated()->json('data.todo.todo_id');
        $occurrenceId = $this->withToken($token)->postJson('/api/v1/payment-records', [
            'todo_id' => $todoId,
            'payment_schedule_id' => $scheduleId,
            'record_title' => 'Electricity January',
            'category_code' => 'utility',
            'billing_month' => '2026-01',
            'payment_state' => 'unpaid',
        ])->assertCreated()->json('data.payment_record.payment_record_id');

        $this->withToken($token)->getJson('/api/v1/payment-schedules/'.$scheduleId)
            ->assertOk()
            ->assertJsonCount(1, 'data.payment_schedule.payment_records')
            ->assertJsonPath('data.payment_schedule.payment_records.0.payment_record_id', $occurrenceId)
            ->assertJsonPath('data.payment_schedule.payment_records.0.payment_schedule_id', $scheduleId);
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
