<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_records', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('todo_id')->nullable()->constrained('todos')->nullOnDelete();
            $table->string('record_title', 200);
            $table->string('category_code', 32)->default('unknown');
            $table->date('billing_month')->nullable();
            $table->date('issued_at')->nullable();
            $table->date('due_at')->nullable();
            $table->date('paid_at')->nullable();
            $table->string('payment_state', 32)->default('unpaid');
            $table->bigInteger('amount_minor')->nullable();
            $table->char('currency_code', 3)->nullable();
            $table->timestampsTz();
            $table->foreign('category_code')->references('code')->on('categories');
            $table->index(['user_id', 'billing_month', 'due_at']);
            $table->index('todo_id');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE payment_records ADD CONSTRAINT payment_records_state_check CHECK (payment_state IN ('unpaid', 'paid_by_user', 'unconfirmed'))");
            DB::statement("ALTER TABLE payment_records ADD CONSTRAINT payment_records_amount_check CHECK (amount_minor IS NULL OR amount_minor >= 0)");
            DB::statement("ALTER TABLE payment_records ADD CONSTRAINT payment_records_currency_amount_check CHECK ((amount_minor IS NULL AND currency_code IS NULL) OR (amount_minor IS NOT NULL AND currency_code IS NOT NULL))");
            DB::statement("ALTER TABLE payment_records ADD CONSTRAINT payment_records_paid_at_check CHECK (payment_state = 'paid_by_user' OR paid_at IS NULL)");
            DB::statement("ALTER TABLE payment_records ADD CONSTRAINT payment_records_billing_month_check CHECK (billing_month IS NULL OR EXTRACT(DAY FROM billing_month) = 1)");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_records');
    }
};
