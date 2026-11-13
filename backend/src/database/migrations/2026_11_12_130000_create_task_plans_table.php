<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('task_plans', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('title', 200);
            $table->string('document_type_code', 32)->default('unknown');
            $table->string('document_importance_code', 32)->default('unknown');
            $table->date('due_at')->nullable();
            $table->string('status_code', 16)->default('open');
            $table->string('created_from', 32)->default('ai_document');
            $table->string('idempotency_key', 128)->nullable();
            $table->softDeletesTz();
            $table->timestampsTz();
            $table->foreign('document_importance_code')->references('code')->on('importance_levels');
            $table->unique(['user_id', 'idempotency_key']);
            $table->index(['user_id', 'status_code', 'due_at']);
        });

        if (Schema::getConnection()->getDriverName() === 'pgsql') {
            Schema::getConnection()->statement("ALTER TABLE task_plans ADD CONSTRAINT task_plans_status_code_check CHECK (status_code IN ('open', 'completed', 'deleted'))");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('task_plans');
    }
};
