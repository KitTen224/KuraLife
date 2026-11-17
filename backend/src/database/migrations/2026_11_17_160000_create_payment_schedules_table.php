<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_schedules', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('schedule_title', 200);
            $table->string('category_code', 32);
            $table->string('payment_method', 32);
            $table->date('start_month');
            $table->date('end_month');
            $table->timestampsTz();
            $table->foreign('category_code')->references('code')->on('categories');
            $table->index(['user_id', 'start_month', 'end_month']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE payment_schedules ADD CONSTRAINT payment_schedules_method_check CHECK (payment_method IN ('convenience_store', 'bank_transfer', 'automatic_card', 'other'))");
            DB::statement("ALTER TABLE payment_schedules ADD CONSTRAINT payment_schedules_start_month_check CHECK (EXTRACT(DAY FROM start_month) = 1)");
            DB::statement("ALTER TABLE payment_schedules ADD CONSTRAINT payment_schedules_end_month_check CHECK (EXTRACT(DAY FROM end_month) = 1)");
            DB::statement("ALTER TABLE payment_schedules ADD CONSTRAINT payment_schedules_range_check CHECK (end_month >= start_month)");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_schedules');
    }
};
