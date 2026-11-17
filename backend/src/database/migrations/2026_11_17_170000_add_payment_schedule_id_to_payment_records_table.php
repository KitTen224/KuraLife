<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_records', function (Blueprint $table): void {
            $table->foreignId('payment_schedule_id')
                ->nullable()
                ->after('todo_id')
                ->constrained('payment_schedules')
                ->nullOnDelete();
            $table->index(['payment_schedule_id', 'billing_month']);
            $table->unique(['payment_schedule_id', 'billing_month'], 'payment_records_schedule_month_unique');
        });
    }

    public function down(): void
    {
        Schema::table('payment_records', function (Blueprint $table): void {
            $table->dropForeign(['payment_schedule_id']);
            $table->dropUnique('payment_records_schedule_month_unique');
            $table->dropIndex(['payment_schedule_id', 'billing_month']);
            $table->dropColumn('payment_schedule_id');
        });
    }
};
