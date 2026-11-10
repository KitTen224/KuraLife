<?php

namespace Tests\Integration;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

final class PostgresAuthSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_auth_schema_runs_on_the_dedicated_postgresql_database(): void
    {
        self::assertSame('pgsql', config('database.default'));
        self::assertSame('kuralife_test', DB::connection()->getDatabaseName());
        self::assertSame('kuralife_test', DB::selectOne('select current_database() as database')->database);

        $response = $this->postJson('/api/v1/auth/register', [
            'email' => 'pgsql@example.com',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ]);

        $response->assertCreated()->assertJsonPath('data.user.email', 'pgsql@example.com');
    }
}
