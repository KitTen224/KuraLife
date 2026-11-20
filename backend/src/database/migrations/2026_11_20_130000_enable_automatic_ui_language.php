<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('user_profiles')->where('ui_language', 'ja')->update(['ui_language' => 'auto']);
        Schema::table('user_profiles', function ($table): void {
            $table->string('ui_language', 10)->default('auto')->change();
        });
    }

    public function down(): void
    {
        DB::table('user_profiles')->where('ui_language', 'auto')->update(['ui_language' => 'ja']);
        Schema::table('user_profiles', function ($table): void {
            $table->string('ui_language', 10)->default('ja')->change();
        });
    }
};
