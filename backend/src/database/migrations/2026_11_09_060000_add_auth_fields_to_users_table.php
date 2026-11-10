<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('email_normalized', 254)->nullable()->after('email');
            $table->string('account_status', 32)->default('active')->after('password');
            $table->timestamp('last_login_at')->nullable()->after('account_status');
        });

        DB::table('users')
            ->select(['id', 'email'])
            ->orderBy('id')
            ->eachById(function (object $user): void {
                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['email_normalized' => mb_strtolower(trim((string) $user->email))]);
            });

        Schema::table('users', function (Blueprint $table): void {
            $table->unique('email_normalized', 'users_email_normalized_unique');
            $table->index('account_status', 'users_account_status_index');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique('users_email_normalized_unique');
            $table->dropIndex('users_account_status_index');
            $table->dropColumn(['email_normalized', 'account_status', 'last_login_at']);
        });
    }
};
