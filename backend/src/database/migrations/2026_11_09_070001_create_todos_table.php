<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('todos', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('title', 200);
            $table->text('action')->nullable();
            $table->string('category_code', 32)->default('unknown');
            $table->string('importance_code', 32)->default('unknown');
            $table->date('due_at')->nullable();
            $table->bigInteger('amount_minor')->nullable();
            $table->char('currency_code', 3)->nullable();
            $table->string('status_code', 16)->default('open');
            $table->timestampTz('completed_at')->nullable();
            $table->string('created_from', 32)->default('manual');
            $table->softDeletesTz();
            $table->timestampsTz();
            $table->foreign('category_code')->references('code')->on('categories');
            $table->foreign('importance_code')->references('code')->on('importance_levels');
            $table->index(['user_id', 'status_code', 'due_at']);
            $table->index(['user_id', 'deleted_at']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE todos ADD CONSTRAINT todos_status_code_check CHECK (status_code IN ('open', 'completed', 'deleted'))");
            DB::statement("ALTER TABLE todos ADD CONSTRAINT todos_amount_minor_check CHECK (amount_minor IS NULL OR amount_minor >= 0)");
            DB::statement("ALTER TABLE todos ADD CONSTRAINT todos_currency_amount_check CHECK ((amount_minor IS NULL AND currency_code IS NULL) OR (amount_minor IS NOT NULL AND currency_code IS NOT NULL))");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('todos');
    }
};
