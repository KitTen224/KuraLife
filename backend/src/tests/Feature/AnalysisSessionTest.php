<?php

namespace Tests\Feature;

use App\Jobs\AnalyzeDocumentJob;
use App\AI\AiDocumentPage;
use App\AI\AnalysisRequest;
use App\Models\AnalysisSession;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

final class AnalysisSessionTest extends TestCase
{
    use RefreshDatabase;

    public function test_privacy_review_must_be_confirmed_before_enqueue(): void
    {
        Http::fake();
        Queue::fake();
        $user = User::factory()->create();

        $this->withToken($this->token($user))->post('/api/v1/analysis-sessions', $this->payload('required'))
            ->assertStatus(422)->assertJsonPath('error.code', 'PRIVACY_REVIEW_REQUIRED');
        $this->assertDatabaseCount('analysis_sessions', 0);
        Http::assertNothingSent();
        Queue::assertNothingPushed();
    }

    public function test_blocked_privacy_review_is_rejected_before_enqueue(): void
    {
        Queue::fake();
        $user = User::factory()->create();

        $this->withToken($this->token($user))->post('/api/v1/analysis-sessions', $this->payload('blocked'))
            ->assertStatus(422)->assertJsonPath('error.code', 'PRIVACY_BLOCKED');
        Queue::assertNothingPushed();
    }

    public function test_active_session_conflict_returns_conflict(): void
    {
        Queue::fake();
        $user = User::factory()->create();
        $token = $this->token($user);
        $this->withToken($token)->post('/api/v1/analysis-sessions', $this->payload('confirmed'))
            ->assertStatus(202);

        $this->withToken($token)->post('/api/v1/analysis-sessions', $this->payload('confirmed'))
            ->assertStatus(409)->assertJsonPath('error.code', 'ANALYSIS_ALREADY_RUNNING');
    }

    public function test_error_session_can_be_retried_once_on_the_same_session(): void
    {
        Queue::fake();
        $user = User::factory()->create();
        $token = $this->token($user);
        $created = $this->withToken($token)->post('/api/v1/analysis-sessions', $this->payload('confirmed'))
            ->assertStatus(202);
        $id = (string) $created->json('data.analysis_session_id');
        AnalysisSession::findOrFail($id)->update(['status' => 'error', 'last_error_code' => 'AI_ANALYSIS_FAILED']);

        $this->withToken($token)->postJson('/api/v1/analysis-sessions/'.$id.'/retry')
            ->assertStatus(202)
            ->assertJsonPath('data.analysis_session_id', $id)
            ->assertJsonPath('data.status', 'queued')
            ->assertJsonPath('data.retry_count', 1);
        $this->assertDatabaseHas('analysis_sessions', ['id' => $id, 'status' => 'queued', 'retry_count' => 1, 'last_error_code' => null]);
        Queue::assertPushed(AnalyzeDocumentJob::class, fn (AnalyzeDocumentJob $job): bool => $job->sessionId === $id);

        AnalysisSession::findOrFail($id)->update(['status' => 'error', 'last_error_code' => 'AI_ANALYSIS_FAILED']);
        $this->withToken($token)->postJson('/api/v1/analysis-sessions/'.$id.'/retry')
            ->assertStatus(409)->assertJsonPath('error.code', 'AI_RETRY_EXHAUSTED');
    }

    public function test_cancel_is_owner_scoped_and_terminal_session_cannot_be_read(): void
    {
        Storage::fake('local');
        Queue::fake();
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $ownerToken = $this->token($owner);
        $created = $this->withToken($ownerToken)->post('/api/v1/analysis-sessions', $this->payload('confirmed'))
            ->assertStatus(202);
        $id = (string) $created->json('data.analysis_session_id');

        $this->withToken($this->token($other))->deleteJson('/api/v1/analysis-sessions/'.$id)
            ->assertStatus(404)->assertJsonPath('error.code', 'RESOURCE_NOT_FOUND');
        $this->withToken($ownerToken)->deleteJson('/api/v1/analysis-sessions/'.$id)
            ->assertStatus(202)->assertJsonPath('data.status', 'cancelled');
        $this->assertDatabaseMissing('analysis_sessions', ['id' => $id]);
        $this->withToken($ownerToken)->getJson('/api/v1/analysis-sessions/'.$id)
            ->assertStatus(404)->assertJsonPath('error.code', 'RESOURCE_NOT_FOUND')
            ->assertJsonMissingPath('data.result');
    }

    public function test_confirmed_upload_returns_accepted_and_status_is_owner_scoped(): void
    {
        Queue::fake();
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $ownerToken = $this->token($owner);
        $otherToken = $this->token($other);
        $created = $this->withToken($ownerToken)->post('/api/v1/analysis-sessions', $this->payload('confirmed'))
            ->assertStatus(202)->assertJsonPath('data.status', 'queued');
        $id = (string) $created->json('data.analysis_session_id');

        $this->withToken($ownerToken)->getJson('/api/v1/analysis-sessions/'.$id)
            ->assertOk()->assertJsonPath('data.status', 'queued');
        $this->withToken($otherToken)->getJson('/api/v1/analysis-sessions/'.$id)
            ->assertNotFound()->assertJsonPath('error.code', 'RESOURCE_NOT_FOUND');
        Queue::assertPushed(AnalyzeDocumentJob::class, fn (AnalyzeDocumentJob $job): bool => $job->sessionId === $id);
    }

    public function test_job_reads_pages_in_page_order_and_persists_only_parsed_result(): void
    {
        Storage::fake('local');
        Http::fake();
        Queue::fake();
        $user = User::factory()->create();
        $created = $this->withToken($this->token($user))->post('/api/v1/analysis-sessions', $this->payload('confirmed'));
        $id = (string) $created->json('data.analysis_session_id');
        $session = AnalysisSession::query()->with('pages')->findOrFail($id);

        $analyzer = Mockery::mock();
        $analyzer->shouldReceive('analyze')->once()->withArgs(function (AnalysisRequest $request): bool {
            return $request->explanationLanguage === 'ja_simple'
                && array_map(static fn (AiDocumentPage $page): int => $page->pageNo, $request->pages) === [1, 2]
                && base64_decode($request->pages[0]->base64Data) === 'first'
                && base64_decode($request->pages[1]->base64Data) === 'second';
        })->andReturn([
            'schema_version' => 'kuralife-ai-result-v2',
            'document_summary' => 'summary',
            'document_language' => 'ja',
            'category' => 'administrative',
            'importance' => 'medium',
            'task_plan' => null,
            'candidates' => [['candidate_key' => 'c1', 'role' => 'standalone', 'parent_candidate_key' => null, 'sort_order' => 0, 'title' => 'Pay', 'action' => 'Pay the amount', 'important_note' => null, 'category' => 'administrative', 'importance' => 'medium', 'due_date' => '2026-12-01', 'amount_minor' => null, 'currency_code' => null, 'billing_month' => null, 'payment_detected' => false, 'source_page_nos' => [2], 'evidence' => 'Page two', 'explanation' => 'Pay the amount.', 'confidence' => 0.9]],
            'next_steps' => [],
            'cautions' => [],
            'warnings' => [],
            'raw_provider_response' => 'must not be persisted',
        ]);
        $this->app->instance('App\\AI\\GeminiDocumentAnalyzer', $analyzer);
        Storage::disk('local')->put($session->pages[0]->temporary_object_key, 'first');
        Storage::disk('local')->put($session->pages[1]->temporary_object_key, 'second');

        (new AnalyzeDocumentJob($id))->handle();

        $this->assertDatabaseHas('analysis_sessions', ['id' => $id, 'status' => 'result']);
        $this->assertDatabaseHas('analysis_candidates', ['analysis_session_id' => $id, 'candidate_key' => 'c1', 'due_at' => '2026-12-01', 'source_page_no' => 2]);
        $this->assertStringNotContainsString('raw_provider_response', json_encode(AnalysisSession::findOrFail($id)->result_json));
        Http::assertNothingSent();
    }

    public function test_expired_session_returns_gone_without_result_body(): void
    {
        Queue::fake();
        $user = User::factory()->create();
        $created = $this->withToken($this->token($user))->post('/api/v1/analysis-sessions', $this->payload('confirmed'));
        $id = (string) $created->json('data.analysis_session_id');
        AnalysisSession::findOrFail($id)->update(['expires_at' => now()->subSecond()]);

        $this->withToken($this->token($user))->getJson('/api/v1/analysis-sessions/'.$id)
            ->assertStatus(410)->assertJsonPath('error.code', 'ANALYSIS_EXPIRED')
            ->assertJsonMissingPath('data.result');
    }

    public function test_job_persists_safe_error_without_raw_exception_payload(): void
    {
        Storage::fake('local');
        Queue::fake();
        Log::spy();
        $user = User::factory()->create();
        $created = $this->withToken($this->token($user))->post('/api/v1/analysis-sessions', $this->payload('confirmed'));
        $id = (string) $created->json('data.analysis_session_id');
        $session = AnalysisSession::query()->with('pages')->findOrFail($id);
        Storage::disk('local')->put($session->pages[0]->temporary_object_key, 'page');
        Storage::disk('local')->put($session->pages[1]->temporary_object_key, 'page');
        $analyzer = Mockery::mock();
        $analyzer->shouldReceive('analyze')->once()->withArgs(fn (AnalysisRequest $request): bool => $request->privacyReviewStatus === 'confirmed')->andThrow(new \RuntimeException('provider secret raw payload'));
        $this->app->instance('App\\AI\\GeminiDocumentAnalyzer', $analyzer);

        (new AnalyzeDocumentJob($id))->handle();

        $session = AnalysisSession::findOrFail($id);
        $this->assertSame('error', $session->status);
        $this->assertSame('AI_ANALYSIS_FAILED', $session->last_error_code);
        $this->assertNull($session->result_json);
        $this->assertStringNotContainsString('provider secret raw payload', $session->toJson());
        Log::shouldHaveReceived('warning')->once()->with('AI analysis failed.', [
            'analysis_session_id' => $id,
            'error_code' => 'AI_ANALYSIS_FAILED',
        ]);

        $this->withToken($this->token($user))->getJson('/api/v1/analysis-sessions/'.$id)
            ->assertOk()
            ->assertJsonPath('data.status', 'error')
            ->assertJsonPath('data.error_code', 'AI_ANALYSIS_FAILED')
            ->assertJsonMissingPath('data.result');
    }

    public function test_late_provider_result_is_discarded_after_cancel(): void
    {
        Storage::fake('local');
        Queue::fake();
        $user = User::factory()->create();
        $created = $this->withToken($this->token($user))->post('/api/v1/analysis-sessions', $this->payload('confirmed'));
        $id = (string) $created->json('data.analysis_session_id');
        $session = AnalysisSession::query()->with('pages')->findOrFail($id);
        foreach ($session->pages as $page) Storage::disk('local')->put($page->temporary_object_key, 'page');

        $analyzer = Mockery::mock();
        $analyzer->shouldReceive('analyze')->once()->andReturnUsing(function () use ($id): array {
            AnalysisSession::findOrFail($id)->update(['status' => 'cancelled']);
            return ['document_summary' => 'late result', 'candidates' => []];
        });
        $this->app->instance('App\\AI\\GeminiDocumentAnalyzer', $analyzer);

        (new AnalyzeDocumentJob($id))->handle();

        $this->assertDatabaseHas('analysis_sessions', ['id' => $id, 'status' => 'cancelled']);
        $this->assertDatabaseCount('analysis_candidates', 0);
        $this->assertNull(AnalysisSession::findOrFail($id)->result_json);
    }

    private function payload(string $privacy): array
    {
        return [
            'pages' => [UploadedFile::fake()->create('page-1.jpg', 10, 'image/jpeg'), UploadedFile::fake()->create('page-2.png', 10, 'image/png')],
            'explanation_language' => 'ja_simple',
            'client_batch_id' => 'batch-'.uniqid(),
            'privacy_review_status' => $privacy,
        ];
    }

    private function token(User $user): string
    {
        return $user->createToken('analysis-test', ['*'], now()->addHour())->plainTextToken;
    }
}
