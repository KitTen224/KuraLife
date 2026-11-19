<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_devices', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('device_key_hash', 64);
            $table->string('platform', 16);
            $table->text('push_token_encrypted')->nullable();
            $table->string('push_token_hash', 64)->nullable();
            $table->string('os_permission_status', 16);
            $table->timestampTz('token_updated_at')->nullable();
            $table->timestampTz('last_seen_at')->nullable();
            $table->timestampTz('revoked_at')->nullable();
            $table->timestampsTz();
            $table->unique(['user_id', 'device_key_hash']);
            $table->index(['user_id', 'revoked_at']);
            $table->index(['push_token_hash', 'revoked_at']);
        });

        $driver = DB::getDriverName();
        if ($driver === 'pgsql') {
            DB::statement("CREATE UNIQUE INDEX user_devices_active_token_unique ON user_devices (push_token_hash) WHERE revoked_at IS NULL AND push_token_hash IS NOT NULL");
            DB::statement("ALTER TABLE user_devices ADD CONSTRAINT user_devices_platform_check CHECK (platform IN ('ios', 'android'))");
            DB::statement("ALTER TABLE user_devices ADD CONSTRAINT user_devices_permission_check CHECK (os_permission_status IN ('granted', 'provisional', 'denied'))");
        } elseif ($driver === 'sqlite') {
            DB::statement("CREATE UNIQUE INDEX user_devices_active_token_unique ON user_devices (push_token_hash) WHERE revoked_at IS NULL AND push_token_hash IS NOT NULL");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('user_devices');
    }
};
