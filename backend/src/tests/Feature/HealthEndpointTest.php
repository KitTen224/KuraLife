<?php

namespace Tests\Feature;

use Tests\TestCase;

final class HealthEndpointTest extends TestCase
{
    public function test_health_endpoint_reports_application_and_database_status(): void
    {
        $response = $this->withHeader('X-Request-Id', 'stage1-test')
            ->getJson('/api/v1/health');

        $response->assertOk()
            ->assertHeader('X-Request-Id', 'stage1-test')
            ->assertJsonPath('data.status', 'ok')
            ->assertJsonPath('data.database', 'up')
            ->assertJsonPath('request_id', 'stage1-test');
    }

    public function test_health_endpoint_generates_a_request_id_when_missing(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertHeader('X-Request-Id')
            ->assertJsonPath('data.status', 'ok')
            ->assertJsonPath('data.database', 'up');

        self::assertNotSame('', (string) $response->json('request_id'));
    }
}
