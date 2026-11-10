<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('todo_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('todo_id')->constrained('todos')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('event_type', 32);
            $table->timestampTz('event_at');
            $table->json('metadata')->nullable();
            $table->index(['todo_id', 'event_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('todo_events');
    }
};
