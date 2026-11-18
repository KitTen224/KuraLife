<?php

namespace App\Jobs;

use App\AI\AiDocumentPage;
use App\AI\AiDocumentAnalyzerException;
use App\AI\AnalysisRequest;
use App\AI\GeminiDocumentAnalyzer;
use App\Models\AnalysisSession;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

final class AnalyzeDocumentJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, SerializesModels;

    public int $timeout = 60;
    public int $tries = 1;

    public function __construct(public readonly string $sessionId) {}

    public function handle(): void
    {
        $session = AnalysisSession::query()->find($this->sessionId);
        if ($session === null) {
            return;
        }

        $started = DB::transaction(function () use ($session): bool {
            $current = AnalysisSession::query()->lockForUpdate()->find($session->getKey());
            if ($current === null || $this->isTerminal($current)) return false;
            if ($this->isExpired($current)) {
                $this->markExpiredIfNeeded($current);
                return false;
            }
            $current->update(['status' => 'analyzing']);
            return true;
        });
        if (!$started) {
            return;
        }

        $session = $session->fresh('pages');
        if ($session === null) return;
        try {
            $pages = $session->pages->sortBy('page_no')->map(fn ($page): AiDocumentPage => new AiDocumentPage(
                pageNo: $page->page_no,
                mimeType: $page->content_type,
                base64Data: base64_encode(Storage::disk('local')->get($page->temporary_object_key)),
                sizeBytes: $page->byte_size,
            ))->values()->all();

            $current = $session->fresh();
            if ($current === null || $this->isTerminal($current) || $this->isExpired($current)) {
                $this->markExpiredIfNeeded($current);
                return;
            }

            /** @var GeminiDocumentAnalyzer $analyzer */
            $analyzer = app(GeminiDocumentAnalyzer::class);
            $result = $analyzer->analyze(new AnalysisRequest(
                privacyReviewStatus: $session->privacy_review_status,
                pages: $pages,
                explanationLanguage: $session->explanation_language,
                clientBatchId: $session->client_batch_id,
            ));
            $parsed = $this->toArray($result);

            $current = $session->fresh();
            if ($current === null || $this->isTerminal($current) || $this->isExpired($current)) {
                $this->markExpiredIfNeeded($current);
                return;
            }

            DB::transaction(function () use ($session, $parsed): void {
                $current = AnalysisSession::query()->lockForUpdate()->find($session->getKey());
                if ($current === null || $this->isTerminal($current) || $this->isExpired($current)) {
                    $this->markExpiredIfNeeded($current);
                    return;
                }
                $current->update([
                    'status' => 'result',
                    'result_json' => [
                        'document_summary' => $parsed['document_summary'] ?? null,
                        'document_language' => $parsed['document_language'] ?? null,
                        'category' => $parsed['category'] ?? 'unknown',
                        'importance' => $parsed['importance'] ?? 'unknown',
                        'task_plan' => $parsed['task_plan'] ?? null,
                        'next_steps' => $parsed['next_steps'] ?? [],
                        'cautions' => $parsed['cautions'] ?? [],
                        'warnings' => $parsed['warnings'] ?? [],
                    ],
                ]);
                foreach (($parsed['candidates'] ?? []) as $candidate) {
                    $candidate = $this->toArray($candidate);
                    $current->candidates()->create([
                        'id' => (string) Str::uuid(),
                        'candidate_key' => (string) ($candidate['candidate_key'] ?? Str::uuid()),
                        'role' => $candidate['role'] ?? 'standalone',
                        'parent_candidate_key' => $candidate['parent_candidate_key'] ?? null,
                        'sort_order' => $candidate['sort_order'] ?? 0,
                        'title' => (string) ($candidate['title'] ?? ''),
                        'action' => $candidate['action'] ?? null,
                        'important_note' => $candidate['important_note'] ?? null,
                        'category_code' => $candidate['category'] ?? 'unknown',
                        'importance_code' => $candidate['importance'] ?? 'unknown',
                        'due_at' => $candidate['due_at'] ?? $candidate['due_date'] ?? null,
                        'amount_minor' => $candidate['amount_minor'] ?? null,
                        'currency_code' => $candidate['currency_code'] ?? null,
                        'billing_month' => $candidate['billing_month'] ?? null,
                        'payment_detected' => $candidate['payment_detected'] ?? false,
                        'source_page_no' => $candidate['source_page_no'] ?? $candidate['source_page_nos'][0] ?? null,
                        'evidence' => $candidate['evidence'] ?? null,
                        'explanation' => $candidate['explanation'] ?? null,
                        'confidence' => $candidate['confidence'] ?? null,
                    ]);
                }
            });
        } catch (Throwable $exception) {
            $safeErrorCode = $this->safeErrorCode($exception);
            Log::warning('AI analysis failed.', [
                'analysis_session_id' => $session->getKey(),
                'error_code' => $safeErrorCode,
            ]);
            $current = $session->fresh();
            if ($current === null || $this->isTerminal($current)) {
                return;
            }
            if ($this->isExpired($current)) {
                $this->markExpiredIfNeeded($current);
                return;
            }
            $current->update(['status' => 'error', 'last_error_code' => $safeErrorCode]);
        }
    }

    private function toArray(mixed $value): array
    {
        if (is_array($value)) {
            return $value;
        }
        if ($value instanceof Arrayable) {
            return $value->toArray();
        }
        if (is_object($value) && method_exists($value, 'toArray')) {
            return (array) $value->toArray();
        }
        return is_object($value) ? get_object_vars($value) : [];
    }

    private function isExpired(?AnalysisSession $session): bool
    {
        return $session?->expires_at === null || $session->expires_at <= CarbonImmutable::now();
    }

    private function isTerminal(AnalysisSession $session): bool
    {
        return in_array($session->status, ['expired', 'cancelled'], true);
    }

    private function markExpiredIfNeeded(?AnalysisSession $session): void
    {
        if ($session !== null && !$this->isTerminal($session) && $this->isExpired($session)) {
            $session->update(['status' => 'expired']);
        }
    }

    private function safeErrorCode(Throwable $exception): string
    {
        if ($exception instanceof AiDocumentAnalyzerException) {
            return $exception->errorCode;
        }

        $message = strtolower($exception->getMessage());
        return str_contains($message, 'timeout') ? 'AI_PROVIDER_TIMEOUT' : 'AI_ANALYSIS_FAILED';
    }
}
