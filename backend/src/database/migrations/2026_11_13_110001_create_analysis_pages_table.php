<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analysis_pages', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('analysis_session_id')->constrained('analysis_sessions')->cascadeOnDelete();
            $table->unsignedTinyInteger('page_no');
            $table->text('temporary_object_key');
            $table->string('content_type', 64);
            $table->unsignedBigInteger('byte_size');
            $table->string('quality_status', 16)->default('accepted');
            $table->timestampTz('expires_at');
            $table->timestampTz('created_at')->useCurrent();
            $table->unique(['analysis_session_id', 'page_no']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analysis_pages');
    }
};
