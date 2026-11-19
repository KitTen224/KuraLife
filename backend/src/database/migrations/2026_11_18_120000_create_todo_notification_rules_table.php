<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('todo_notification_rules', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('todo_id')->constrained('todos')->cascadeOnDelete();
            $table->unsignedSmallInteger('lead_days');
            $table->boolean('enabled')->default(true);
            $table->timestampsTz();
            $table->unique(['todo_id', 'lead_days']);
            $table->index(['todo_id', 'enabled', 'lead_days']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE todo_notification_rules ADD CONSTRAINT todo_notification_rules_lead_days_check CHECK (lead_days IN (1, 3, 7))");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('todo_notification_rules');
    }
};
