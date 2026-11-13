<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analysis_candidates', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('analysis_session_id')->constrained('analysis_sessions')->cascadeOnDelete();
            $table->string('candidate_key', 128);
            $table->string('role', 16);
            $table->string('parent_candidate_key', 128)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->string('title', 200);
            $table->text('action')->nullable();
            $table->text('important_note')->nullable();
            $table->string('category_code', 32)->default('unknown');
            $table->string('importance_code', 32)->default('unknown');
            $table->date('due_at')->nullable();
            $table->bigInteger('amount_minor')->nullable();
            $table->char('currency_code', 3)->nullable();
            $table->char('billing_month', 7)->nullable();
            $table->unsignedTinyInteger('source_page_no')->nullable();
            $table->text('evidence')->nullable();
            $table->text('explanation')->nullable();
            $table->decimal('confidence', 4, 3)->nullable();
            $table->string('save_status', 16)->default('unsaved');
            $table->unsignedBigInteger('saved_todo_id')->nullable();
            $table->timestampsTz();
            $table->unique(['analysis_session_id', 'candidate_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analysis_candidates');
    }
};
