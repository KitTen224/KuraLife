<?php

namespace Tests\Integration;

use App\Models\PaymentRecord;
use App\Models\Todo;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

final class PostgresStage3SchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_stage3_schema_uses_isolated_postgres_and_canonical_seeds(): void
    {
        self::assertSame('kuralife_test', DB::getDatabaseName());
        self::assertSame(7, DB::table('categories')->count());
        self::assertSame(4, DB::table('importance_levels')->count());
        self::assertTrue(Schema::hasTable('todos'));
        self::assertTrue(Schema::hasTable('todo_events'));
        self::assertTrue(Schema::hasTable('payment_records'));
    }

    public function test_postgres_constraints_reject_invalid_payment_state_and_preserve_nullable_todo_link(): void
    {
        $user = User::query()->create([
            'name' => 'Postgres Stage 3',
            'email' => 'pg-stage3@example.com',
            'email_normalized' => 'pg-stage3@example.com',
            'password' => 'hashed-password',
            'account_status' => 'active',
        ]);
        $todo = $user->todos()->create(['title' => 'Postgres task']);

        $payment = PaymentRecord::query()->create([
            'user_id' => $user->id,
            'todo_id' => $todo->id,
            'record_title' => 'Linked payment',
            'category_code' => 'unknown',
            'billing_month' => '2026-11-01',
            'payment_state' => 'unpaid',
        ]);
        $todo->delete();
        self::assertSame($todo->id, $payment->fresh()->todo_id);
        $payment->update(['todo_id' => null]);
        self::assertNull($payment->fresh()->todo_id);

        $this->expectException(QueryException::class);
        DB::table('payment_records')->insert([
            'user_id' => $user->id,
            'record_title' => 'Invalid state',
            'category_code' => 'unknown',
            'payment_state' => 'invalid',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }
}
