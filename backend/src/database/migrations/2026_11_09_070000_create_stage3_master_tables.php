<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table): void {
            $table->string('code', 32)->primary();
            $table->string('label_ja', 80);
            $table->boolean('active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('importance_levels', function (Blueprint $table): void {
            $table->string('code', 32)->primary();
            $table->string('label_ja', 80);
            $table->boolean('active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        $now = now();
        DB::table('categories')->insert([
            ['code' => 'administrative', 'label_ja' => '行政', 'active' => true, 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'insurance', 'label_ja' => '保険', 'active' => true, 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'tax', 'label_ja' => '税金', 'active' => true, 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'housing', 'label_ja' => '住居・家賃', 'active' => true, 'sort_order' => 4, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'utility', 'label_ja' => '公共料金', 'active' => true, 'sort_order' => 5, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'school', 'label_ja' => '学校関係', 'active' => true, 'sort_order' => 6, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'unknown', 'label_ja' => '分類不明', 'active' => true, 'sort_order' => 7, 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('importance_levels')->insert([
            ['code' => 'high', 'label_ja' => '高', 'active' => true, 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'medium', 'label_ja' => '中', 'active' => true, 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'low', 'label_ja' => '低', 'active' => true, 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'unknown', 'label_ja' => '未確認', 'active' => true, 'sort_order' => 4, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('importance_levels');
        Schema::dropIfExists('categories');
    }
};
