<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('todos', function (Blueprint $table): void {
            $table->foreignId('task_plan_id')->nullable()->after('user_id')->constrained('task_plans')->cascadeOnDelete();
            $table->foreignId('parent_todo_id')->nullable()->after('task_plan_id')->constrained('todos')->nullOnDelete();
            $table->string('role', 16)->default('standalone')->after('parent_todo_id');
            $table->unsignedSmallInteger('sort_order')->default(0)->after('role');
            $table->text('important_note')->nullable()->after('action');
            $table->unsignedSmallInteger('source_page_no')->nullable()->after('sort_order');
            $table->index(['task_plan_id', 'role', 'sort_order']);
        });

        if (Schema::getConnection()->getDriverName() === 'pgsql') {
            Schema::getConnection()->statement("ALTER TABLE todos ADD CONSTRAINT todos_role_check CHECK (role IN ('standalone', 'goal', 'subtask'))");
        }
    }

    public function down(): void
    {
        Schema::table('todos', function (Blueprint $table): void {
            $table->dropForeign(['parent_todo_id']);
            $table->dropForeign(['task_plan_id']);
            $table->dropIndex(['task_plan_id', 'role', 'sort_order']);
            $table->dropColumn(['task_plan_id', 'parent_todo_id', 'role', 'sort_order', 'important_note', 'source_page_no']);
        });
    }
};
