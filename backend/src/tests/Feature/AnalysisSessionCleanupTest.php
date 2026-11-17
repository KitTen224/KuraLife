<?php

namespace Tests\Feature;

use App\Models\AnalysisSession;
use App\Models\User;
use App\Services\AnalysisSessionCleanup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

final class AnalysisSessionCleanupTest extends TestCase
{
    use RefreshDatabase;

    public function test_purge_deletes_objects_and_transient_metadata(): void
    {
        Storage::fake('local');
        $session = $this->sessionWithTransientData();
        $existingKey = $session->pages()->firstOrFail()->temporary_object_key;
        Storage::disk('local')->put($existingKey, 'temporary page');

        app(AnalysisSessionCleanup::class)->purge($session->getKey());

        Storage::disk('local')->assertMissing($existingKey);
        $this->assertDatabaseMissing('analysis_sessions', ['id' => $session->getKey()]);
        $this->assertDatabaseMissing('analysis_pages', ['analysis_session_id' => $session->getKey()]);
        $this->assertDatabaseMissing('analysis_candidates', ['analysis_session_id' => $session->getKey()]);
    }

    public function test_purge_is_idempotent_when_called_again_or_object_is_missing(): void
    {
        Storage::fake('local');
        $session = $this->sessionWithTransientData();

        $cleanup = app(AnalysisSessionCleanup::class);
        $cleanup->purge($session->getKey());
        $cleanup->purge($session->getKey());

        $this->assertDatabaseMissing('analysis_sessions', ['id' => $session->getKey()]);
    }

    public function test_storage_failure_keeps_metadata_for_a_later_retry(): void
    {
        $session = $this->sessionWithTransientData();
        $disk = Mockery::mock();
        $disk->shouldReceive('delete')->once()->andThrow(new \RuntimeException('provider secret must not be exposed'));
        Storage::shouldReceive('disk')->once()->with('local')->andReturn($disk);

        try {
            app(AnalysisSessionCleanup::class)->purge($session->getKey());
            self::fail('Expected cleanup to fail when storage is unavailable.');
        } catch (\RuntimeException $exception) {
            self::assertSame('ANALYSIS_STORAGE_CLEANUP_FAILED', $exception->getMessage());
        }

        $this->assertDatabaseHas('analysis_sessions', ['id' => $session->getKey()]);
        $this->assertDatabaseHas('analysis_pages', ['analysis_session_id' => $session->getKey()]);
    }

    private function sessionWithTransientData(): AnalysisSession
    {
        $user = User::factory()->create();
        $session = AnalysisSession::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'user_id' => $user->getKey(),
            'status' => 'cancelled',
            'privacy_review_status' => 'confirmed',
            'explanation_language' => 'ja_simple',
            'client_batch_id' => 'cleanup-'.uniqid(),
            'page_count' => 2,
            'expires_at' => now()->addMinutes(5),
            'result_json' => ['document_summary' => 'transient'],
        ]);
        $session->pages()->createMany([
            [
                'id' => (string) \Illuminate\Support\Str::uuid(),
                'page_no' => 1,
                'temporary_object_key' => 'analysis-sessions/'.$session->getKey().'/page-01.jpg',
                'content_type' => 'image/jpeg',
                'byte_size' => 10,
                'expires_at' => now()->addMinutes(5),
            ],
            [
                'id' => (string) \Illuminate\Support\Str::uuid(),
                'page_no' => 2,
                'temporary_object_key' => 'analysis-sessions/'.$session->getKey().'/page-02.jpg',
                'content_type' => 'image/jpeg',
                'byte_size' => 10,
                'expires_at' => now()->addMinutes(5),
            ],
        ]);
        $session->candidates()->create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'candidate_key' => 'cleanup-candidate',
            'role' => 'standalone',
            'title' => 'Transient candidate',
        ]);

        return $session;
    }
}
