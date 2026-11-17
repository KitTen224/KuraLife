<?php

namespace Tests\Feature;

use App\Models\AnalysisSession;
use App\Models\User;
use App\Services\AnalysisSessionExpiryPurger;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

final class AnalysisSessionExpiryPurgerTest extends TestCase
{
    use RefreshDatabase;

    public function test_purger_expires_and_removes_due_and_terminal_sessions_but_keeps_active_sessions(): void
    {
        Storage::fake('local');
        $expired = $this->makeAnalysisSession('queued', now()->subMinute(), 'expired-page.jpg');
        $cancelled = $this->makeAnalysisSession('cancelled', now()->addMinutes(5), 'cancelled-page.jpg');
        $active = $this->makeAnalysisSession('analyzing', now()->addMinutes(5), 'active-page.jpg');
        Storage::disk('local')->put('expired-page.jpg', 'expired');
        Storage::disk('local')->put('active-page.jpg', 'active');

        $purged = app(AnalysisSessionExpiryPurger::class)->purgeDue();

        self::assertSame(2, $purged);
        $this->assertDatabaseMissing('analysis_sessions', ['id' => $expired->getKey()]);
        $this->assertDatabaseMissing('analysis_sessions', ['id' => $cancelled->getKey()]);
        $this->assertDatabaseHas('analysis_sessions', ['id' => $active->getKey(), 'status' => 'analyzing']);
        Storage::disk('local')->assertMissing('expired-page.jpg');
        Storage::disk('local')->assertExists('active-page.jpg');
    }

    public function test_purger_honors_limit_and_command_is_registered(): void
    {
        Storage::fake('local');
        $first = $this->makeAnalysisSession('expired', now()->subMinutes(2), 'first-page.jpg');
        $second = $this->makeAnalysisSession('expired', now()->subMinute(), 'second-page.jpg');

        $this->artisan('analysis-sessions:purge-expired', ['--limit' => 1])
            ->expectsOutput('Purged 1 analysis session(s).')
            ->assertExitCode(0);

        $this->assertDatabaseMissing('analysis_sessions', ['id' => $first->getKey()]);
        $this->assertDatabaseHas('analysis_sessions', ['id' => $second->getKey()]);
    }

    public function test_storage_failure_keeps_expired_metadata_for_a_later_retry(): void
    {
        $session = $this->makeAnalysisSession('expired', now()->subMinute(), 'retry-page.jpg');
        $disk = Mockery::mock();
        $disk->shouldReceive('delete')->once()->andThrow(new \RuntimeException('storage unavailable'));
        Storage::shouldReceive('disk')->once()->with('local')->andReturn($disk);

        $purged = app(AnalysisSessionExpiryPurger::class)->purgeDue();

        self::assertSame(0, $purged);
        $this->assertDatabaseHas('analysis_sessions', ['id' => $session->getKey(), 'status' => 'expired']);
    }

    private function makeAnalysisSession(string $status, \DateTimeInterface $expiresAt, string $objectKey): AnalysisSession
    {
        $user = User::factory()->create();
        $session = AnalysisSession::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'user_id' => $user->getKey(),
            'status' => $status,
            'privacy_review_status' => 'confirmed',
            'explanation_language' => 'ja_simple',
            'client_batch_id' => 'expiry-'.uniqid(),
            'page_count' => 1,
            'expires_at' => $expiresAt,
        ]);
        $session->pages()->create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'page_no' => 1,
            'temporary_object_key' => $objectKey,
            'content_type' => 'image/jpeg',
            'byte_size' => 10,
            'expires_at' => $expiresAt,
        ]);

        return $session;
    }
}
