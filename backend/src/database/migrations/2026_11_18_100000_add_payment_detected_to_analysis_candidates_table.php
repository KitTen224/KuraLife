<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('analysis_candidates', function (Blueprint $table): void {
            $table->boolean('payment_detected')->default(false)->after('billing_month');
        });
    }

    public function down(): void
    {
        Schema::table('analysis_candidates', function (Blueprint $table): void {
            $table->dropColumn('payment_detected');
        });
    }
};
