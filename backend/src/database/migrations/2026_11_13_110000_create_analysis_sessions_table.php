<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analysis_sessions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('status', 16)->default('queued');
            $table->string('privacy_review_status', 16);
            $table->boolean('redaction_applied')->default(false);
            $table->string('explanation_language', 16);
            $table->string('client_batch_id', 128);
            $table->unsignedSmallInteger('retry_count')->default(0);
            $table->unsignedSmallInteger('page_count');
            $table->json('result_json')->nullable();
            $table->string('last_error_code', 64)->nullable();
            $table->timestampTz('expires_at');
            $table->timestampsTz();
            $table->index(['user_id', 'expires_at', 'status']);
            $table->unique(['user_id', 'client_batch_id']);
            $table->index(['user_id', 'status']);
        });

        if (Schema::getConnection()->getDriverName() === 'pgsql') {
            Schema::getConnection()->statement("CREATE UNIQUE INDEX analysis_sessions_one_active_per_user ON analysis_sessions (user_id) WHERE status IN ('queued', 'analyzing')");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('analysis_sessions');
    }
};
