<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_deliveries', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('todo_id')->constrained('todos')->restrictOnDelete();
            $table->foreignId('rule_id')->constrained('todo_notification_rules')->restrictOnDelete();
            $table->foreignId('device_id')->constrained('user_devices')->restrictOnDelete();
            $table->timestampTz('scheduled_at');
            $table->timestampTz('sent_at')->nullable();
            $table->string('status', 16)->default('queued');
            $table->string('provider_message_id')->nullable();
            $table->string('error_code', 64)->nullable();
            $table->unsignedSmallInteger('attempt_count')->default(0);
            $table->timestampTz('next_attempt_at')->nullable();
            $table->timestampsTz();
            $table->unique(['todo_id', 'rule_id', 'scheduled_at', 'device_id']);
            $table->index(['status', 'next_attempt_at']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE notification_deliveries ADD CONSTRAINT notification_deliveries_status_check CHECK (status IN ('queued','sending','retry_wait','accepted','failed','cancelled','unknown'))");
            DB::statement('ALTER TABLE notification_deliveries ADD CONSTRAINT notification_deliveries_attempt_count_check CHECK (attempt_count BETWEEN 0 AND 3)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_deliveries');
    }
};
